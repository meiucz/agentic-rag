"""
memory.py
---------
Stores chat history per session.
Each session has a list of {question, sql, answer} turns.
When a new question comes in, last 5 turns are sent to Gemini as context
so follow-up questions like "what about EU countries?" work correctly.
"""
from collections import defaultdict

# session_id -> list of turns
_memory: dict[str, list] = defaultdict(list)

MAX_TURNS = 5  # how many past Q&As to include as context

def add_turn(session_id: str, question: str, sql: str, answer: str):
    _memory[session_id].append({
        "question": question,
        "sql": sql,
        "answer": answer
    })
    # Keep only last MAX_TURNS
    if len(_memory[session_id]) > MAX_TURNS:
        _memory[session_id] = _memory[session_id][-MAX_TURNS:]

def get_history(session_id: str) -> list:
    return _memory.get(session_id, [])

def clear_session(session_id: str):
    if session_id in _memory:
        del _memory[session_id]

def build_history_string(session_id: str) -> str:
    """
    Formats past Q&A turns into a string for the LLM prompt.
    """
    history = get_history(session_id)
    if not history:
        return ""
    lines = ["Previous conversation context:"]
    for i, turn in enumerate(history, 1):
        lines.append(f"Q{i}: {turn['question']}")
        lines.append(f"A{i}: {turn['answer']}")
    return "\n".join(lines)
