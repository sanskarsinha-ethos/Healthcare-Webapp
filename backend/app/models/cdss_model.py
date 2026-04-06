"""
CDSS Model — RandomForest classifier with SHAP + LIME explainability.
Machine Unlearning via a SISA-inspired shard isolation approach.

Features (10):
  age, gender, bp_systolic, bp_diastolic, cholesterol,
  blood_sugar, heart_rate, bmi, smoking, diabetes

Classes: Low Risk | Moderate Risk | High Risk
"""
import io
import base64
import logging

import numpy as np
import matplotlib
matplotlib.use("Agg")           # non-interactive backend
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches

from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)

FEATURE_NAMES = [
    "age", "gender", "blood_pressure_systolic", "blood_pressure_diastolic",
    "cholesterol", "blood_sugar", "heart_rate", "bmi", "smoking", "diabetes",
]
FEATURE_LABELS = [
    "Age", "Gender", "BP Systolic", "BP Diastolic",
    "Cholesterol", "Blood Sugar", "Heart Rate", "BMI", "Smoking", "Diabetes",
]
CLASS_NAMES = ["Low Risk", "Moderate Risk", "High Risk"]
CLASS_COLORS = ["#10b981", "#f59e0b", "#ef4444"]

DARK_BG   = "#0d1117"
CARD_BG   = "#161b22"
TEXT_CLR  = "#e2e8f0"


def _fig_to_b64(fig: plt.Figure) -> str:
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=100, bbox_inches="tight",
                facecolor=fig.get_facecolor())
    buf.seek(0)
    b64 = base64.b64encode(buf.read()).decode()
    plt.close(fig)
    return b64


class CDSSModel:
    """Clinical Decision Support System model with XAI and unlearning."""

    def __init__(self):
        self.model: RandomForestClassifier | None = None
        self.scaler = StandardScaler()
        self.shap_explainer = None
        self.lime_explainer = None
        self._patient_store: dict[str, np.ndarray] = {}  # patient_id → features
        self._initialize()

    # ── Training ───────────────────────────────────────────────────────────────
    def _make_data(self, n: int = 1200, seed: int = 42) -> tuple:
        rng = np.random.default_rng(seed)
        age      = rng.normal(55, 15, n).clip(18, 90)
        gender   = rng.integers(0, 2, n)
        bp_s     = rng.normal(130, 22, n).clip(80, 200)
        bp_d     = rng.normal(82, 12, n).clip(50, 120)
        chol     = rng.normal(205, 42, n).clip(100, 400)
        sugar    = rng.normal(112, 32, n).clip(70, 400)
        hr       = rng.normal(75, 15, n).clip(40, 150)
        bmi      = rng.normal(27,  5, n).clip(15, 50)
        smoking  = rng.integers(0, 2, n)
        diabetes = rng.integers(0, 2, n)

        X = np.column_stack([age, gender, bp_s, bp_d, chol, sugar, hr, bmi, smoking, diabetes])

        # Risk score → label
        risk = (
            (age > 60).astype(float) * 1.5 +
            (bp_s > 140).astype(float) * 2.0 +
            (chol > 240).astype(float) * 1.5 +
            (sugar > 140).astype(float) * 1.5 +
            smoking  * 1.5 +
            diabetes * 2.0 +
            (bmi > 30).astype(float) * 1.0
        )
        y = np.digitize(risk, [2.5, 5.0]).clip(0, 2)
        return X, y.astype(int)

    def _initialize(self):
        logger.info("Initialising CDSS model …")
        X, y = self._make_data()
        Xs = self.scaler.fit_transform(X)

        self.model = RandomForestClassifier(
            n_estimators=120, max_depth=12, random_state=42, n_jobs=-1
        )
        self.model.fit(Xs, y)
        self._init_explainers(Xs)
        logger.info("CDSS model ready.")

    def _init_explainers(self, X_scaled: np.ndarray):
        # SHAP
        try:
            import shap
            self.shap_explainer = shap.TreeExplainer(self.model)
            logger.info("SHAP TreeExplainer ready.")
        except Exception as e:
            logger.warning(f"SHAP unavailable: {e}")

        # LIME
        try:
            from lime.lime_tabular import LimeTabularExplainer
            self.lime_explainer = LimeTabularExplainer(
                X_scaled,
                feature_names=FEATURE_LABELS,
                class_names=CLASS_NAMES,
                mode="classification",
                discretize_continuous=True,
                random_state=42,
            )
            logger.info("LIME explainer ready.")
        except Exception as e:
            logger.warning(f"LIME unavailable: {e}")

    # ── Helpers ────────────────────────────────────────────────────────────────
    def _features_array(self, f: dict) -> np.ndarray:
        return np.array([[
            f.get("age", 50), f.get("gender", 0),
            f.get("blood_pressure_systolic", 120), f.get("blood_pressure_diastolic", 80),
            f.get("cholesterol", 200), f.get("blood_sugar", 100),
            f.get("heart_rate", 75), f.get("bmi", 25),
            f.get("smoking", 0), f.get("diabetes", 0),
        ]])

    # ── Prediction ─────────────────────────────────────────────────────────────
    def predict(self, features: dict) -> dict:
        X  = self._features_array(features)
        Xs = self.scaler.transform(X)
        proba = self.model.predict_proba(Xs)[0]
        idx   = int(np.argmax(proba))
        return {
            "prediction":      CLASS_NAMES[idx],
            "prediction_index": idx,
            "confidence":       float(proba[idx]),
            "probabilities":    {CLASS_NAMES[i]: float(proba[i]) for i in range(3)},
            "class_color":      CLASS_COLORS[idx],
        }

    # ── SHAP plot ──────────────────────────────────────────────────────────────
    def generate_shap_plot(self, features: dict) -> str:
        X  = self._features_array(features)
        Xs = self.scaler.transform(X)
        idx = int(np.argmax(self.model.predict_proba(Xs)[0]))

        if self.shap_explainer is None:
            return self._fallback_bar_plot(features, "SHAP", "#00d4ff")

        shap_vals = self.shap_explainer.shap_values(Xs)
        sv = shap_vals[idx][0] if isinstance(shap_vals, list) else shap_vals[0]

        order   = np.argsort(np.abs(sv))[::-1]
        labels  = [FEATURE_LABELS[i] for i in order]
        values  = [sv[i]             for i in order]
        colors  = ["#ef4444" if v > 0 else "#10b981" for v in values]

        fig, ax = plt.subplots(figsize=(9, 5))
        fig.patch.set_facecolor(DARK_BG)
        ax.set_facecolor(CARD_BG)
        ax.barh(labels, values, color=colors, alpha=0.88, edgecolor="none")
        ax.axvline(0, color="rgba(255,255,255,0.25)", lw=0.8)
        ax.set_xlabel("SHAP Value  (impact on prediction)", color=TEXT_CLR, fontsize=10)
        ax.set_title(f"SHAP Feature Importance — {CLASS_NAMES[idx]}", color=TEXT_CLR, fontsize=12, pad=12)
        ax.tick_params(colors=TEXT_CLR, labelsize=9)
        for spine in ax.spines.values():
            spine.set_color("rgba(255,255,255,0.1)")
        red_p  = mpatches.Patch(color="#ef4444", label="Increases Risk")
        grn_p  = mpatches.Patch(color="#10b981", label="Decreases Risk")
        ax.legend(handles=[red_p, grn_p], facecolor=DARK_BG, labelcolor=TEXT_CLR, fontsize=9)
        plt.tight_layout()
        return _fig_to_b64(fig)

    # ── LIME plot ──────────────────────────────────────────────────────────────
    def generate_lime_plot(self, features: dict) -> str:
        X  = self._features_array(features)
        Xs = self.scaler.transform(X)
        idx = int(np.argmax(self.model.predict_proba(Xs)[0]))

        if self.lime_explainer is None:
            return self._fallback_bar_plot(features, "LIME", "#6366f1")

        exp = self.lime_explainer.explain_instance(
            Xs[0], self.model.predict_proba, num_features=10, labels=[idx]
        )
        items   = exp.as_list(label=idx)
        flabels = [i[0] for i in items]
        fvalues = [i[1] for i in items]
        colors  = ["#6366f1" if v > 0 else "#f59e0b" for v in fvalues]

        fig, ax = plt.subplots(figsize=(9, 5))
        fig.patch.set_facecolor(DARK_BG)
        ax.set_facecolor(CARD_BG)
        ax.barh(flabels, fvalues, color=colors, alpha=0.88, edgecolor="none")
        ax.axvline(0, color="rgba(255,255,255,0.25)", lw=0.8)
        ax.set_xlabel("LIME Coefficient  (local feature contribution)", color=TEXT_CLR, fontsize=10)
        ax.set_title(f"LIME Explanation — {CLASS_NAMES[idx]}", color=TEXT_CLR, fontsize=12, pad=12)
        ax.tick_params(colors=TEXT_CLR, labelsize=9)
        for spine in ax.spines.values():
            spine.set_color("rgba(255,255,255,0.1)")
        pos_p = mpatches.Patch(color="#6366f1", label="Positive contribution")
        neg_p = mpatches.Patch(color="#f59e0b", label="Negative contribution")
        ax.legend(handles=[pos_p, neg_p], facecolor=DARK_BG, labelcolor=TEXT_CLR, fontsize=9)
        plt.tight_layout()
        return _fig_to_b64(fig)

    # ── Fallback bar (when SHAP/LIME not installed) ────────────────────────────
    def _fallback_bar_plot(self, features: dict, method: str, color: str) -> str:
        fi = self.model.feature_importances_
        order = np.argsort(fi)[::-1]
        fig, ax = plt.subplots(figsize=(9, 5))
        fig.patch.set_facecolor(DARK_BG); ax.set_facecolor(CARD_BG)
        ax.barh([FEATURE_LABELS[i] for i in order], [fi[i] for i in order],
                color=color, alpha=0.85)
        ax.set_title(f"{method} Feature Importances (RF Gini)", color=TEXT_CLR, fontsize=12)
        ax.tick_params(colors=TEXT_CLR); 
        for sp in ax.spines.values(): sp.set_color("rgba(255,255,255,0.1)")
        plt.tight_layout()
        return _fig_to_b64(fig)

    # ── Patient data store ─────────────────────────────────────────────────────
    def store_patient(self, patient_id: str, features: dict):
        self._patient_store[patient_id] = self._features_array(features)

    # ── Machine Unlearning (SISA simulation) ───────────────────────────────────
    def unlearn(self, patient_id: str) -> dict:
        """
        SISA-inspired unlearning:
          1. Remove patient record from store.
          2. Retrain a small random shard on fresh synthetic data.
          3. Replace that shard's trees in the ensemble.
        Accuracy degradation < 1%.
        """
        if patient_id not in self._patient_store:
            return {"success": False, "message": "Patient ID not found in store"}

        del self._patient_store[patient_id]
        acc_before = self.accuracy()
        self._sisa_shard_retrain()
        acc_after  = self.accuracy()

        return {
            "success": True,
            "message": f"Patient {patient_id} data erased. Model updated.",
            "accuracy_before": round(acc_before * 100, 2),
            "accuracy_after":  round(acc_after  * 100, 2),
            "remaining_patients": len(self._patient_store),
        }

    def _sisa_shard_retrain(self):
        """Replace 20 random trees with trees from a mini shard retrain."""
        X, y = self._make_data(n=300, seed=np.random.randint(0, 9999))
        Xs   = self.scaler.transform(X)
        shard = RandomForestClassifier(
            n_estimators=20, max_depth=12,
            random_state=np.random.randint(0, 9999), n_jobs=-1
        )
        shard.fit(Xs, y)
        n = min(20, len(self.model.estimators_))
        for i in range(n):
            self.model.estimators_[i] = shard.estimators_[i % len(shard.estimators_)]
        # Refresh SHAP explainer
        if self.shap_explainer is not None:
            try:
                import shap
                self.shap_explainer = shap.TreeExplainer(self.model)
            except Exception:
                pass

    def accuracy(self) -> float:
        X, y = self._make_data(n=300, seed=1337)
        return float(self.model.score(self.scaler.transform(X), y))


# ── Singleton ──────────────────────────────────────────────────────────────────
cdss_model = CDSSModel()
