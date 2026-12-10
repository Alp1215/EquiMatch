"""
EDU-62: Baseline similarity model (EquiMatch AI module)

Given one partner university course, returns the 3 most similar OSTİM courses
with a similarity score between 0 and 1 (TF-IDF + cosine similarity).

The result is a suggestion only; the final decision stays with the coordinator.

Course format (same fields as the `courses` table, EDU-54):
    {"id": 1, "code": "SENG 204", "name": "...", "ects": 6,
     "description": "...", "learning_outcomes": "..."}
"""

from sklearn.metrics.pairwise import cosine_similarity

try:  # imported as a package (backend: from ai.similarity import ...)
    from .preprocessing import build_course_text, has_enough_information, make_vectorizer
except ImportError:  # run directly inside the ai/ folder
    from preprocessing import build_course_text, has_enough_information, make_vectorizer

TOP_K = 3


def _course_text(course: dict) -> str:
    return build_course_text(
        course.get("name", ""),
        course.get("description"),
        course.get("learning_outcomes"),
    )


def suggest_similar_courses(partner_course: dict, ostim_courses: list[dict], top_k: int = TOP_K) -> dict:
    """
    Returns:
      {"enough_info": True, "suggestions": [{"course": {...}, "similarity": 0.62}, ...]}
    or, if the partner course has no usable description:
      {"enough_info": False, "message": "Not enough information", "suggestions": []}
    """
    if not has_enough_information(partner_course.get("description")):
        return {"enough_info": False, "message": "Not enough information", "suggestions": []}

    # Only OSTİM courses that have a description can be compared.
    candidates = [c for c in ostim_courses if has_enough_information(c.get("description"))]
    if not candidates:
        return {"enough_info": False, "message": "No OSTİM course descriptions available", "suggestions": []}

    texts = [_course_text(c) for c in candidates] + [_course_text(partner_course)]
    matrix = make_vectorizer().fit_transform(texts)

    # Last row = partner course; compare it with every OSTİM course.
    scores = cosine_similarity(matrix[-1], matrix[:-1])[0]
    ranked = sorted(zip(candidates, scores), key=lambda pair: pair[1], reverse=True)[:top_k]

    return {
        "enough_info": True,
        "suggestions": [
            {"course": course, "similarity": round(float(score), 2)} for course, score in ranked
        ],
    }


if __name__ == "__main__":
    # Quick check with SAMPLE texts written for testing (not real course data).
    ostim = [
        {"id": 1, "code": "TEST 101", "name": "Software Testing", "ects": 5,
         "description": "Unit testing, integration testing, test case design, test automation tools and software quality."},
        {"id": 2, "code": "TEST 102", "name": "Database Systems", "ects": 6,
         "description": "Relational model, SQL queries, normalization, indexing and transaction management."},
        {"id": 3, "code": "TEST 103", "name": "Software Project Management", "ects": 5,
         "description": "Scrum, sprint planning, risk management, scheduling, cost estimation and project tracking."},
        {"id": 4, "code": "TEST 104", "name": "Machine Learning", "ects": 6,
         "description": "Supervised learning, regression, classification, clustering and model evaluation."},
    ]
    partner = {"id": 99, "code": "SQA 300", "name": "Software Quality Assurance", "ects": 6,
               "description": "Software quality metrics, test automation, unit tests and quality assurance processes."}

    result = suggest_similar_courses(partner, ostim)
    for s in result["suggestions"]:
        print(f'{s["course"]["code"]} {s["course"]["name"]}: {s["similarity"]}')

    print(suggest_similar_courses({"name": "Unknown", "description": ""}, ostim))
