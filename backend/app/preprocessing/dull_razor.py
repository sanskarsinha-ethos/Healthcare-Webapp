"""
Dull Razor Hair Removal Algorithm for dermoscopic images.

Steps:
  1. Convert to grayscale
  2. Morphological blackhat → detects dark thin hair structures
  3. Threshold → binary hair mask
  4. cv2.inpaint (Telea) → fills hair pixels with surrounding skin texture
"""
import cv2
import numpy as np
import logging

logger = logging.getLogger(__name__)


def apply_dull_razor(image_bytes: bytes) -> np.ndarray:
    """
    Apply Dull Razor preprocessing to remove hair artifacts.

    Args:
        image_bytes: Raw JPEG/PNG bytes.
    Returns:
        Preprocessed BGR numpy array (224x224).
    """
    try:
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        image = cv2.imdecode(arr, cv2.IMREAD_COLOR)

        if image is None:
            raise ValueError("cv2.imdecode returned None — invalid image bytes")

        # Resize to CNN input size
        image = cv2.resize(image, (224, 224))

        # ── Step 1: Grayscale ─────────────────────────────────────────────────
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        # ── Step 2: Blackhat morphology ───────────────────────────────────────
        #   Blackhat = closing(img) - img → reveals dark structures on light bg
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9))
        blackhat = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)

        # ── Step 3: Threshold → binary hair mask ─────────────────────────────
        blurred = cv2.GaussianBlur(blackhat, (3, 3), 0)
        _, mask = cv2.threshold(blurred, 10, 255, cv2.THRESH_BINARY)

        # Dilate mask to cover hair edges
        dk = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        mask = cv2.dilate(mask, dk, iterations=1)

        # ── Step 4: Inpaint ───────────────────────────────────────────────────
        result = cv2.inpaint(image, mask, inpaintRadius=3, flags=cv2.INPAINT_TELEA)

        n_pixels = int(np.sum(mask > 0))
        logger.debug(f"Dull Razor: {n_pixels} hair pixels removed")
        return result

    except Exception as exc:
        logger.warning(f"Dull Razor failed ({exc}); returning original image")
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is not None:
            return cv2.resize(img, (224, 224))
        return np.zeros((224, 224, 3), dtype=np.uint8)
