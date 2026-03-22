"""
cache.py
--------
Caches query results so identical questions never call Gemini twice.
Uses an in-memory LRU cache — stores last 200 unique queries.
Key = question text (lowercased + stripped)
Value = full pipeline result dict
"""
from cachetools import LRUCache

# Stores up to 200 unique query results in memory
query_cache = LRUCache(maxsize=200)

def get_cached(question: str):
    key = question.lower().strip()
    return query_cache.get(key)

def set_cached(question: str, result: dict):
    key = question.lower().strip()
    query_cache[key] = result

def clear_cache():
    query_cache.clear()

def cache_size():
    return len(query_cache)
