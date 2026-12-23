FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /srv
COPY requirements.txt .
RUN pip install --timeout 180 --no-cache-dir -r requirements.txt
RUN useradd -m app && mkdir -p /storage/prescriptions && chown -R app /storage
COPY . .
USER app
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000"]
