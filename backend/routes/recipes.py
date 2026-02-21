"""HTTP routes for recipes endpoint."""

from __future__ import annotations

import logging
from typing import Any

from flask import Blueprint, jsonify, request

from models.schemas import RecipeRequest, VALID_MEAL_TYPES
from services.openrouter_service import OpenRouterService

logger = logging.getLogger(__name__)

recipes_bp = Blueprint("recipes", __name__)


def _validate_recipe_request(payload: Any) -> RecipeRequest:
    """Validate incoming request payload and convert to RecipeRequest.

    Args:
        payload: Parsed JSON request body.

    Returns:
        Validated RecipeRequest.

    Raises:
        ValueError: If payload is missing required fields or contains invalid values.
    """

    if not isinstance(payload, dict):
        raise ValueError("Body requestu musi być obiektem JSON.")

    if "ingredients" not in payload:
        raise ValueError("Pole 'ingredients' jest wymagane.")

    ingredients = payload.get("ingredients")
    if not isinstance(ingredients, list):
        raise ValueError("Pole 'ingredients' musi być listą.")

    if len(ingredients) == 0:
        raise ValueError("Lista składników nie może być pusta.")

    cleaned_ingredients: list[str] = []
    for item in ingredients:
        if not isinstance(item, str) or not item.strip():
            raise ValueError("Każdy składnik musi być niepustym stringiem.")
        cleaned_ingredients.append(item.strip())

    meal_type = payload.get("meal_type")
    if meal_type is None:
        raise ValueError("Pole 'meal_type' jest wymagane.")

    if not isinstance(meal_type, str) or not meal_type.strip():
        raise ValueError("Pole 'meal_type' musi być niepustym stringiem.")

    meal_type_clean = meal_type.strip()
    if meal_type_clean not in VALID_MEAL_TYPES:
        allowed = ", ".join(sorted(VALID_MEAL_TYPES))
        raise ValueError(f"Nieprawidłowy typ posiłku. Dozwolone: {allowed}.")

    return RecipeRequest(ingredients=cleaned_ingredients, meal_type=meal_type_clean)


@recipes_bp.post("/api/recipes")
def post_recipes():
    """Generate recipe suggestions from the AI model.

    Returns:
        JSON response conforming to the API contract.
    """

    try:
        payload = request.get_json(silent=True)
        recipe_request = _validate_recipe_request(payload)

        service = OpenRouterService()
        result = service.get_recipes(ingredients=recipe_request.ingredients, meal_type=recipe_request.meal_type)

        return jsonify(result), 200

    except ValueError as exc:
        return jsonify({"status": "error", "message": str(exc)}), 400

    except RuntimeError as exc:
        # Configuration errors (e.g. missing OPENROUTER_API_KEY) should not be reported
        # to the client as "AI communication" issues.
        logger.exception("Configuration/runtime error in POST /api/recipes")
        if "OPENROUTER_API_KEY" in str(exc):
            return jsonify({"status": "error", "message": "Błąd konfiguracji serwera."}), 500

        return jsonify({"status": "error", "message": "Błąd wewnętrzny serwera."}), 500

    except Exception:
        logger.exception("Unhandled error in POST /api/recipes")
        return (
            jsonify({"status": "error", "message": "Błąd komunikacji z modelem AI. Spróbuj ponownie."}),
            500,
        )
