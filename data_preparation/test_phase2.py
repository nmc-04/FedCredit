import json
import unittest
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import HTTPException

from backend.service import preprocessing_bank, preprocessing_banks
from data_preparation.compatibility import build_compatibility_matrix
from data_preparation.imbalance_strategies import StrategyError, apply_strategy, get_strategy, smote_resample, strategy_registry
from data_preparation.preprocess import PreparationError, fit_preprocessor, validate_partition_schema


ROOT = Path(__file__).resolve().parents[1]


class Phase2PreprocessingTests(unittest.TestCase):
    def test_strategy_registry_is_dataset_specific(self):
        self.assertEqual(get_strategy("german").strategy_name, "SMOTE")
        self.assertEqual(get_strategy("taiwan").strategy_name, "SMOTE")
        self.assertEqual(get_strategy("home_credit").strategy_name, "SMOTE")
        self.assertEqual(get_strategy("lending_club").strategy_name, "SMOTE")
        self.assertTrue(get_strategy("lending_club").available)
        self.assertTrue(get_strategy("lending_club").validated)
        self.assertEqual(get_strategy("lending_club").sampling_strategy, "auto")

    def test_smote_changes_training_only_and_preserves_provenance(self):
        X = np.array([[0.0], [1.0], [2.0], [10.0], [11.0], [12.0]], dtype=np.float32)
        y = np.array([0, 0, 0, 1, 1, 1], dtype=np.int64)
        out_X, out_y, synthetic, report = apply_strategy("german", X, y, [], 42)
        self.assertEqual(report["status"], "skipped_balanced")
        self.assertEqual(int(synthetic.sum()), 0)
        self.assertEqual(len(out_X), len(X))

        X_imbalanced = np.vstack([X, [[20.0], [21.0], [22.0]]])
        y_imbalanced = np.array([0, 0, 0, 1, 1, 1, 0, 0, 0])
        out_X, out_y, synthetic, report = apply_strategy("german", X_imbalanced, y_imbalanced, [], 42)
        self.assertEqual(report["status"], "resampled")
        self.assertEqual(report["result_counts"]["0"], report["result_counts"]["1"])
        self.assertEqual(int(synthetic.sum()), report["synthetic_samples"])
        self.assertEqual(len(out_X), len(out_y))

    def test_lending_club_smote_is_available(self):
        X = np.array([[0.0], [1.0], [2.0], [10.0], [11.0], [12.0], [13.0]], dtype=np.float32)
        y = np.array([0, 0, 0, 0, 1, 1, 1], dtype=np.int64)
        out_X, out_y, synthetic, report = apply_strategy("lending_club", X, y, [], 42)
        self.assertEqual(report["sampling_strategy"], "auto")
        self.assertEqual(report["result_counts"]["0"], report["result_counts"]["1"])
        self.assertEqual(int(synthetic.sum()), report["synthetic_samples"])
        self.assertEqual(len(out_X), len(out_y))

    def test_smote_preserves_one_hot_and_missing_indicator_groups(self):
        X = np.array([
            [0.0, 1.0, 0.0, 0.0],
            [1.0, 1.0, 0.0, 0.0],
            [2.0, 0.0, 1.0, 1.0],
            [3.0, 0.0, 1.0, 1.0],
            [4.0, 0.0, 1.0, 0.0],
            [5.0, 0.0, 1.0, 0.0],
        ], dtype=np.float32)
        y = np.array([0, 0, 0, 0, 1, 1], dtype=np.int64)
        out_X, out_y, synthetic, report = smote_resample(X, y, [[1, 2], [3]], 42, sampling_strategy="auto")
        self.assertEqual(report["sampling_strategy"], "auto")
        synthetic_rows = out_X[synthetic]
        self.assertTrue(np.all(np.isin(synthetic_rows[:, [1, 2, 3]], [0.0, 1.0])))
        self.assertTrue(np.allclose(synthetic_rows[:, [1, 2]].sum(axis=1), 1.0))
        self.assertTrue(np.all(np.isin(out_y, [0, 1])))

    def test_unknown_strategy_dataset_fails(self):
        with self.assertRaises(StrategyError):
            get_strategy("unknown")
    def test_phase1_manifest_and_partition_integrity(self):
        manifest = json.loads((ROOT / "data_preparation" / "output" / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["seed"], 42)
        self.assertEqual(manifest["integrity"]["cross_client_training_overlap_count"], 0)
        self.assertEqual(manifest["integrity"]["cross_client_all_split_overlap_count"], 0)
        self.assertTrue(manifest["integrity"]["global_holdout_excluded_from_client_training"])
        self.assertTrue(manifest["integrity"]["all_client_training_validation_disjoint"])

    def test_mixed_type_missing_values_are_imputed_and_ordered(self):
        train = pd.DataFrame({"income": [10.0, np.nan, 30.0, 40.0], "segment": ["a", "b", None, "a"]})
        validation = pd.DataFrame({"income": [1000.0, np.nan], "segment": ["new", None]})
        processor, names, numeric, categorical = fit_preprocessor(train, ["income", "segment"])
        transformed = processor.transform(validation[["income", "segment"]])
        self.assertEqual(numeric, ["income"])
        self.assertEqual(categorical, ["segment"])
        self.assertEqual(list(names), [str(value) for value in processor.get_feature_names_out()])
        self.assertTrue(np.isfinite(transformed).all())
        self.assertEqual(transformed.shape[1], len(names))

    def test_fit_is_training_only(self):
        train = pd.DataFrame({"income": [10.0, 20.0, 30.0], "segment": ["a", "a", "b"]})
        validation = pd.DataFrame({"income": [1000000.0], "segment": ["b"]})
        processor, _, _, _ = fit_preprocessor(train, ["income", "segment"])
        numeric_imputer = processor.named_transformers_["numeric"].named_steps["imputer"]
        self.assertEqual(float(numeric_imputer.statistics_[0]), 20.0)
        processor.transform(validation[["income", "segment"]])
        self.assertEqual(float(numeric_imputer.statistics_[0]), 20.0)

    def test_incompatible_schema_is_rejected(self):
        frame = pd.DataFrame({"income": [1], "target": [0], "extra": [2]})
        with self.assertRaises(PreparationError):
            validate_partition_schema(frame, ["income"], "target", "fixture")

    def test_current_loan_matrix_does_not_invent_compatibility(self):
        matrix = build_compatibility_matrix(ROOT.parent / "taiwan" / "taiwan.csv", ROOT / "data_preparation" / "loan_profiles.json")
        self.assertEqual({item["status"] for item in matrix["loan_types"]}, {"UNRESOLVED"})
        self.assertEqual(len(matrix["loan_types"]), 5)

    def test_preprocessing_artifacts_cover_all_banks(self):
        manifest = json.loads((ROOT / "data_preparation" / "preprocessed" / "preprocessing_manifest.json").read_text(encoding="utf-8"))
        self.assertEqual([item["bank_id"] for item in manifest["banks"]], [f"bank-{index}" for index in range(1, 6)])
        for bank_id in [f"bank-{index}" for index in range(1, 6)]:
            bank_dir = ROOT / "data_preparation" / "preprocessed" / bank_id
            self.assertTrue((bank_dir / "preprocessor.joblib").exists())
            self.assertTrue((bank_dir / "feature_schema.json").exists())
            self.assertTrue((bank_dir / "train.npz").exists())
            self.assertTrue((bank_dir / "validation.npz").exists())
            self.assertTrue((bank_dir / "holdout.npz").exists())

    def test_bank5_active_preprocessing_uses_training_only_smote(self):
        latest = json.loads((ROOT / "data_preparation" / "preprocessed" / "latest" / "bank-5.json").read_text(encoding="utf-8"))
        report = latest["report"]
        self.assertEqual(report["status"], "completed")
        self.assertTrue(report["phase3_ready"])
        self.assertEqual(report["imbalance_strategy"]["configured"]["strategy_name"], "SMOTE")
        self.assertEqual(report["imbalance_strategy"]["configured"]["sampling_strategy"], "auto")
        self.assertEqual(report["imbalance_strategy"]["execution"]["synthetic_samples"], 4000)
        self.assertFalse(report["imbalance_strategy"]["validation_resampled"])
        self.assertFalse(report["imbalance_strategy"]["holdout_resampled"])
        self.assertEqual(report["leakage_controls"]["fit_on"], "authorized_bank_training_only")
        self.assertFalse(report["leakage_controls"]["holdout_used_for_fit"])

    def test_bank_scope_cannot_read_another_bank(self):
        self.assertEqual([item["bank_id"] for item in preprocessing_banks(x_role="bank", x_bank_id="bank-2")["banks"]], ["bank-2"])
        with self.assertRaises(HTTPException) as context:
            preprocessing_bank("bank-3", x_role="bank", x_bank_id="bank-2")
        self.assertEqual(context.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()
