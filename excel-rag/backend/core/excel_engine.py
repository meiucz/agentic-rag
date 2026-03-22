"""
excel_engine.py
---------------
Loads Excel into DuckDB.
For files above 100MB, uses chunked loading instead of loading all at once.
"""
import duckdb
import pandas as pd
import os

CHUNK_SIZE = 10000      # rows per chunk for large files
LARGE_FILE_MB = 100     # threshold in MB to trigger chunking

class ExcelEngine:
    def __init__(self, excel_path: str):
        if not os.path.exists(excel_path):
            raise FileNotFoundError(f"Excel file not found: {excel_path}")

        file_size_mb = os.path.getsize(excel_path) / (1024 * 1024)
        self.conn = duckdb.connect(database=":memory:")

        if file_size_mb > LARGE_FILE_MB:
            print(f"Large file detected ({file_size_mb:.1f}MB) — loading in chunks...")
            self.df = self._load_in_chunks(excel_path)
        else:
            self.df = pd.read_excel(excel_path)

        self.conn.register("data", self.df)
        print(f"Loaded {len(self.df)} rows x {len(self.df.columns)} columns ({file_size_mb:.1f}MB)")

    def _load_in_chunks(self, excel_path: str) -> pd.DataFrame:
        """
        Loads a large Excel file in chunks and concatenates into one DataFrame.
        Prevents memory crashes on files above 100MB.
        """
        chunks = []
        chunk_iter = pd.read_excel(excel_path, chunksize=CHUNK_SIZE)
        for i, chunk in enumerate(chunk_iter):
            chunks.append(chunk)
            print(f"  Loaded chunk {i+1} ({len(chunk)} rows)")
        return pd.concat(chunks, ignore_index=True)

    def get_schema(self) -> dict:
        schema = {}
        for col in self.df.columns:
            dtype = str(self.df[col].dtype)
            sample_values = self.df[col].dropna().unique()[:3].tolist()
            schema[col] = {
                "type": dtype,
                "sample_values": [str(v) for v in sample_values]
            }
        return schema

    def get_schema_string(self) -> str:
        lines = ["Table name: `data`", "Columns:"]
        for col, info in self.get_schema().items():
            samples = ", ".join(info["sample_values"])
            lines.append(f"  - {col} ({info['type']}): e.g. {samples}")
        return "\n".join(lines)

    def run_query(self, sql: str) -> list[dict]:
        try:
            result_df = self.conn.execute(sql).fetchdf()
            return result_df.to_dict(orient="records")
        except Exception as e:
            raise ValueError(f"SQL execution error: {e}")

    def reload(self, excel_path: str):
        file_size_mb = os.path.getsize(excel_path) / (1024 * 1024)
        if file_size_mb > LARGE_FILE_MB:
            self.df = self._load_in_chunks(excel_path)
        else:
            self.df = pd.read_excel(excel_path)
        self.conn.register("data", self.df)
        print("Excel data reloaded.")
