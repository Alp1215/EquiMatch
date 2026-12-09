"""
EDU-61: Text preprocessing for course similarity (EquiMatch AI module)

What it does:
  1. Builds one text per course from name + description + learning outcomes
  2. Lowercases the text and removes punctuation and numbers
  3. Removes stop words: English stop words + words common to every course text
  4. Returns a TF-IDF vectorizer configured with these rules (used by EDU-62 / EDU-63)

A course with no description is marked as "not enough information"
(coordinator requirement: availability of official course descriptions).
"""

import re

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer

# Words that appear in almost every course description and say nothing about the content.
COURSE_STOP_WORDS = {
    "course", "courses", "student", "students", "introduce", "introduces", "introduction",
    "topic", "topics", "include", "includes", "including", "cover", "covers", "basic",
    "fundamental", "fundamentals", "concept", "concepts", "learn", "able", "understand",
    "knowledge", "skill", "skills", "lecture", "lectures", "week", "weeks", "semester",
    "outcome", "outcomes", "objective", "objectives", "use", "using", "various", "also",
}

STOP_WORDS = ENGLISH_STOP_WORDS.union(COURSE_STOP_WORDS)

# Fewer meaningful words than this -> not enough information to suggest a match.
MIN_WORDS = 5


def build_course_text(name: str, description: str | None, learning_outcomes: str | None = None) -> str:
    """Joins the fields the AI compares. The name is included because it is a strong signal."""
    parts = [name or "", description or "", learning_outcomes or ""]
    return " ".join(p.strip() for p in parts if p and p.strip())


def clean_text(text: str) -> str:
    """Lowercase, keep letters only, remove stop words and very short words."""
    text = text.lower()
    text = re.sub(r"[^a-zçğıöşü\s]", " ", text)  # drop punctuation and numbers
    words = [w for w in text.split() if w not in STOP_WORDS and len(w) > 2]
    return " ".join(words)


def has_enough_information(description: str | None) -> bool:
    """False if the course has no usable description."""
    if not description:
        return False
    return len(clean_text(description).split()) >= MIN_WORDS


def make_vectorizer() -> TfidfVectorizer:
    """TF-IDF with our cleaning rules. Single words and two-word phrases (e.g. 'unit testing')."""
    return TfidfVectorizer(
        preprocessor=clean_text,
        ngram_range=(1, 2),
        sublinear_tf=True,
    )


if __name__ == "__main__":
    # Quick check with sample texts (not real course data).
    sample = build_course_text(
        "Software Testing",
        "This course introduces students to the fundamentals of software testing, "
        "including unit testing, integration testing and test automation.",
        "Students will be able to design test cases and use automated testing tools.",
    )
    print("Original:", sample)
    print("Cleaned :", clean_text(sample))
    print("Enough information (no description):", has_enough_information(None))
    print("Enough information (sample):", has_enough_information(sample))
