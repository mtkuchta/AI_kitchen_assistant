"""Service layer for communicating with OpenRouter API.

This is the only module that should contain logic related to:
- Prompt construction
- Calling the OpenRouter API (OpenAI-compatible)
- Parsing model responses
- Retry on invalid JSON
"""

from __future__ import annotations

import json
import os
from typing import Any

from openai import OpenAI

SYSTEM_PROMPT = (
    "Jesteś asystentem kuchennym. Twoim zadaniem jest proponowanie przepisów "
    "na podstawie dostępnych składników.\n"
    "Odpowiadaj wyłącznie w języku polskim.\n"
    "Zawsze zwracaj odpowiedź w formacie JSON zgodnym ze schematem który otrzymasz.\n"
    "Nie dodawaj żadnego tekstu poza JSON-em. Nie używaj bloków kodu (``` json).\n"
)

DEFAULT_MODEL = "anthropic/claude-sonnet-4-6"


def build_user_prompt(ingredients: list[str], meal_type: str) -> str:
    """Build the dynamic user prompt.

    Args:
        ingredients: List of ingredients provided by the user.
        meal_type: Meal type (śniadanie, obiad, kolacja, deser).

    Returns:
        Prompt to be used as the user message.
    """

    ingredients_str = ", ".join(ingredients)
    return (
        f"Mam następujące składniki: {ingredients_str}.\n"
        f"Chcę przygotować: {meal_type}.\n\n"
        "Zaproponuj 2-3 przepisy które można przygotować z tych składników (lub większości z nich).\n"
        "Jeśli żaden przepis nie jest możliwy wyłącznie z podanych składników, "
        "wskaż jakich składników brakuje.\n\n"
        "Zwróć odpowiedź jako JSON w następującym formacie:\n"
        "{\n"
        '  "status": "recipes_found" lub "missing_ingredients",\n'
        '  "recipes": [\n'
        "    {\n"
        '      "name": "nazwa przepisu",\n'
        '      "ingredients_used": ["składnik1", "składnik2"],\n'
        '      "missing_ingredients": ["brakujący składnik"],\n'
        '      "steps": ["krok 1", "krok 2", "krok 3"]\n'
        "    }\n"
        "  ],\n"
        '  "shopping_list": ["składnik do kupienia"]\n'
        "}\n\n"
        'Jeśli status to "recipes_found", shopping_list może być pustą listą [].\n'
        'Jeśli status to "missing_ingredients", recipes może być pustą listą [].\n'
    )


def parse_model_response(content: str) -> dict[str, Any]:
    """Parse model text response as JSON.

    The model is instructed to return pure JSON, but sometimes it can still wrap it in
    a code fence. This function strips such wrappers before parsing.

    Args:
        content: Raw text response from the AI model.

    Returns:
        Parsed JSON response as a dict.

    Raises:
        ValueError: If the content cannot be parsed as JSON.
    """

    cleaned = (content or "").strip()

    if cleaned.startswith("```"):
        # Split on the first code fence and keep the inner section if possible.
        parts = cleaned.split("```")
        if len(parts) >= 2:
            cleaned = parts[1].strip()

        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:].strip()

    return json.loads(cleaned)


class OpenRouterService:
    """Encapsulates OpenRouter calls."""

    def __init__(self) -> None:
        api_key = os.getenv("OPENROUTER_API_KEY")
        if not api_key:
            raise RuntimeError("Missing OPENROUTER_API_KEY")

        # OpenRouter exposes an OpenAI-compatible API.
        self._client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=api_key,
            timeout=30.0,
        )

        self._model = os.getenv("AI_MODEL", DEFAULT_MODEL)

    def get_recipes(self, ingredients: list[str], meal_type: str) -> dict[str, Any]:
        """Generate recipe suggestions using the configured AI model.

        Args:
            ingredients: List of ingredients.
            meal_type: Meal type.

        Returns:
            Dict matching API response schema.

        Raises:
            ValueError: If the model response is invalid JSON even after a retry.
            Exception: For network/API errors.
        """

        user_prompt = build_user_prompt(ingredients=ingredients, meal_type=meal_type)

        content = self._call_model(user_prompt=user_prompt)

        try:
            return parse_model_response(content)
        except ValueError:
            # One retry with the same prompt.
            content_retry = self._call_model(user_prompt=user_prompt)
            return parse_model_response(content_retry)

    def _call_model(self, user_prompt: str) -> str:
        """Call the model and return text content.

        Args:
            user_prompt: User prompt to send.

        Returns:
            The model's message content.
        """

        response = self._client.chat.completions.create(
            model=self._model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
        )

        return response.choices[0].message.content or ""
