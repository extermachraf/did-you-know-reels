"""Speech-to-text with word times, on any computer.
  Mac with Apple Silicon -> mlx-whisper (fast, uses the Apple GPU)
  Linux / Windows (WSL) / Intel Mac -> faster-whisper (NVIDIA GPU if there is one, else CPU)
Both return the same shape: {"text": "...", "words": [{"word": "Hello", "start": 0.12, "end": 0.40}, ...]}
Set WHISPER_BACKEND=mlx or WHISPER_BACKEND=faster to force one."""
import os, platform

MODELS = {  # size -> (mlx-whisper repo, faster-whisper name)
    'small': ('mlx-community/whisper-small.en-mlx', 'small.en'),
    'large': ('mlx-community/whisper-large-v3-turbo', 'large-v3-turbo'),
}
_fw = {}

def backend():
    b = os.environ.get('WHISPER_BACKEND')
    if b: return b
    if platform.system() == 'Darwin' and platform.machine() == 'arm64':
        try:
            import mlx_whisper  # noqa: F401
            return 'mlx'
        except ImportError: pass
    return 'faster'

def transcribe(path, size='small', words=False):
    mlx_repo, fw_name = MODELS[size]
    if backend() == 'mlx':
        import mlx_whisper
        r = mlx_whisper.transcribe(path, path_or_hf_repo=mlx_repo, word_timestamps=words)
        ws = [{'word': w['word'], 'start': w['start'], 'end': w['end']} for s in r['segments'] for w in s.get('words', [])]
        return {'text': r['text'], 'words': ws}
    from faster_whisper import WhisperModel
    if fw_name not in _fw:
        try:
            import ctranslate2; gpu = ctranslate2.get_cuda_device_count() > 0
        except Exception: gpu = False
        _fw[fw_name] = WhisperModel(fw_name, device='cuda' if gpu else 'cpu', compute_type='float16' if gpu else 'int8')
    segs, _ = _fw[fw_name].transcribe(path, language='en', word_timestamps=words)
    segs = list(segs)
    ws = [{'word': w.word, 'start': w.start, 'end': w.end} for s in segs for w in (s.words or [])]
    return {'text': ''.join(s.text for s in segs), 'words': ws}
