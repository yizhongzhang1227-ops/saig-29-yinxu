"""Read-only SAIG writing suggestions. The only browser input is a topic from a fixed list."""
import json
import os
import re
import subprocess
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

MODEL = "deepseek-v4.1-flash-1214"
TOPICS = {
    'print': ['送印前复核', '印前自动检查没有拦截项，如何在交印前复核文本、出血和材质？'],
    'warning': ['印前有待复核项', '印前出现需要人工核对的提示，如何根据提示复查边界、裁切与图像清晰度？'],
    'block': ['印前存在阻断项', '印前存在阻断项，如何核对清单里的文件对应、编号和尺寸，修正后再确认？'],
}
SYSTEM = ("你是活动执行团队的交接编辑。根据给出的通用场景，直接写两句连贯的中文祈使句，"
          "每句给出可执行的一个复核步骤，合计45至90个汉字。说明具体对照对象。"
          "只写正文。不要附带格式、标题、问候、网址、金额、人名或预设具体数据。"
          "不要编造已检查的结果，不要代替人工批准、施工决策或出片确认。")
APP = Path('/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness')
BRIDGE = Path(os.environ.get('SAIG_LOCAL_BRIDGE', Path.home() / 'Library/Application Support/SAIG-Fanda/赛事通道.mjs'))
LIMIT = threading.BoundedSemaphore(2)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError("redirect")


def advise(topic):
    _, prompt = TOPICS[topic]
    if os.environ.get('SAIG_OFFLINE') == '1':
        raise RuntimeError('offline')
    payload = dict(model=MODEL, temperature=0.2, max_tokens=2048, stream=False,
                   thinking={'type':'disabled'},
                   messages=[{'role':'system', 'content':SYSTEM}, {'role':'user','content':prompt}])
    data = json.dumps(payload, ensure_ascii=False).encode()
    endpoint = os.environ.get('SAIG_CHAT_URL', '').strip()
    if endpoint:
        url = urlsplit(endpoint)
        if url.scheme != 'https' or not url.hostname or url.username or url.password or url.query or url.fragment:
            raise ValueError('invalid endpoint')
        request = urllib.request.Request(endpoint, data,
            headers={'Content-Type':'application/json', 'Authorization':'Bearer ' + os.environ['SAIG_API_KEY']})
        with urllib.request.build_opener(NoRedirect).open(request, timeout=17) as reply:
            result = json.loads(reply.read(65000))
        text = result['choices'][0]['message']['content']
    else:
        if not APP.is_file() or not BRIDGE.is_file():
            raise RuntimeError('no channel')
        response = subprocess.run([str(APP), str(BRIDGE)], input=data, capture_output=True, check=True,
                                  timeout=17, env={**os.environ, 'ELECTRON_RUN_AS_NODE':'1'})
        result = json.loads(response.stdout)
        if result.get('status'):
            raise RuntimeError('channel unavailable')
        text = result['answer']
    if result.get('model') != MODEL:
        raise ValueError('unexpected model')
    text = ' '.join(text.split())
    if not 25 <= len(text) <= 180 or re.search(r'[<>]|https?://|[0-9]{5,}|\bsk-', text):
        raise ValueError('invalid response')
    return {'model': MODEL, 'text':text}


def reply(data):
    """Only accept an enumerated situation. Never forward the HTTP body."""
    if not isinstance(data, dict) or set(data) != {'topic'} or type(data['topic']) is not str or data['topic'] not in TOPICS:
        return {'error': '不支持的场景'}, 400
    if not LIMIT.acquire(blocking=False):
        return {'error': '正忙'}, 429
    try:
        try:
            return advise(data['topic']), 200
        except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, IndexError, AttributeError, RuntimeError):
            return {'error': '实时建议暂不可用'}, 503
    finally:
        LIMIT.release()


class LocalHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, data, status=200, mime="application/json"):
        body = data if isinstance(data,bytes) else json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") != ADDRESS or self.path != '/':
            return self.send({},404)
        html=Path(__file__).with_name('印序.html').read_text()
        html=html.replace("connect-src 'none'", "connect-src 'self'",1)
        html=html.replace('</head>', '<meta name="print-advice" content="local"></head>', 1)
        return self.send(html.encode(),mime='text/html')

    def do_POST(self):
        if (self.path != '/advice' or self.headers.get("Host") != ADDRESS or
            self.headers.get("Origin") != 'http://' + ADDRESS or
            self.headers.get_content_type() != 'application/json'):
            return self.send({},403)
        try:
            self.connection.settimeout(6)
            size=int(self.headers.get('Content-Length',0))
            if not 0 < size <= 80:
                return self.send({},413)
            data=json.loads(self.rfile.read(size))
        except (ValueError, OSError):
            return self.send({},400)
        return self.send(*reply(data))


ADDRESS='127.0.0.1:18729'
if __name__=='__main__':
    if not Path(__file__).with_name('印序.html').is_file():
        raise SystemExit('请先运行 node build.cjs')
    with ThreadingHTTPServer(('127.0.0.1',18729),LocalHandler) as server:
        print('印序 · 本机版 http://' + ADDRESS + '/')
        server.serve_forever()
