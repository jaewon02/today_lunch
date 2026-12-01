# Vercel 서버리스 진입점: backend/app 의 FastAPI 앱을 그대로 노출한다.
# backend/app 안의 모듈들이 `from router.router import ...` 같은 최상위 import를 쓰므로
# 해당 폴더를 import 경로에 추가한다.
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend", "app"))

from main import app  # noqa: E402,F401
