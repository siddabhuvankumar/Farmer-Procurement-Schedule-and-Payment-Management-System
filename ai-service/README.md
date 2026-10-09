# SIH26032 AI Service

Run:
```bash
python -m venv .venv && source .venv/bin/activate   # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
# optional Mongo-aware training:
set MONGO_URI=mongodb://127.0.0.1:27017             # Windows
export MONGO_URI=mongodb://127.0.0.1:27017          # macOS/Linux
uvicorn app:app --reload --port 8000
```

Then open http://127.0.0.1:8000/docs

Train models on demand:
```bash
curl http://127.0.0.1:8000/train
```
