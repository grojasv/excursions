# Sargui's voice, started by speech/record.mjs and never by hand: it says one sentence at a time and listens to what it said.
# argv: the models' folder, es, ca or en, the settings (speech/config.json), how many processor threads
#   in, one JSON a line:   { text, seed, out }   the text with its numbers in words, where to write the WAV (24 kHz, 16-bit)
#   out, one JSON a line:  { score, heard, seconds }   score: 0 is perfect; over 0.15 it is not what was written, or sounds wrong
# Spanish and English: Chatterbox speaks with the invented voice of speech/sargui.flac. Catalan: F5-CaTTS says it, so the accent is
# really Catalan, and Chatterbox then gives it the same voice. Everything is on this computer: nothing is fetched, nothing is sent.
import difflib, json, os, re, sys, tempfile, types, unicodedata
from pathlib import Path
home, lang, cfg, threads = Path(sys.argv[1]), sys.argv[2], json.loads(sys.argv[3]), int(sys.argv[4])
answers = os.fdopen(os.dup(1), 'w', buffering=1)  # the libraries print to stdout: only the answers go down the pipe
os.dup2(2, 1)
os.environ.update(HF_HOME=f'{home}/hf', HF_HUB_OFFLINE='1')
import librosa, numpy as np, soundfile as sf, torch
from faster_whisper import WhisperModel
from chatterbox.models.s3gen import S3Gen
torch.set_num_threads(threads)  # the real cores: more of them is slower
REF, RATE = str(Path(__file__).resolve().parent / 'sargui.flac'), 24000
model = lambda name: next(home.glob(f'hf/hub/models--{name}/snapshots/*'))

strict = S3Gen.load_state_dict
def load(self, state, **_):  # the v3 file leaves out two fixed tables that the code makes by itself
    r = strict(self, state, strict=False)
    assert set(r.missing_keys) <= {'tokenizer._mel_filters', 'tokenizer.window'} and not r.unexpected_keys, r
    return r
S3Gen.load_state_dict = load

def half(net):  # the heavy part of a model in half precision: twice as quick on a processor that knows bfloat16, and it sounds the same
    full = net.forward
    def forward(*a, **k):
        with torch.autocast('cpu', dtype=torch.bfloat16):
            return full(*a, **k).float()
    net.forward = forward


if lang == 'ca':
    sys.modules['f5_tts.model.trainer'] = types.SimpleNamespace(Trainer=None)  # training, and all it needs: not used here
    import f5_tts.infer.utils_infer as infer
    from f5_tts.model import CFM, DiT
    from f5_tts.model.utils import get_tokenizer
    from safetensors.torch import load_file
    from chatterbox.vc import ChatterboxVC
    infer.convert_char_to_pinyin = lambda texts, polyphone=True: [list(t) for t in texts]  # the model card: skip it for Catalan
    card = model('BSC-LT--F5-CaTTS')
    vocab, size = get_tokenizer(f'{card}/Small/vocab.txt', 'custom')
    net = CFM(
        transformer=DiT(dim=768, depth=18, heads=12, ff_mult=2, text_dim=512, text_mask_padding=False, conv_layers=4, pe_attn_head=1, text_num_embeds=size, mel_dim=100),
        mel_spec_kwargs=dict(n_fft=1024, hop_length=256, win_length=1024, n_mel_channels=100, target_sample_rate=RATE, mel_spec_type='vocos'),
        odeint_kwargs=dict(method='euler'), vocab_char_map=vocab)
    saved = torch.load(next(card.glob('Small/*.pt')), map_location='cpu', weights_only=True, mmap=True)['ema_model_state_dict']
    net.load_state_dict({k.replace('ema_model.', ''): v for k, v in saved.items() if k not in ('initted', 'step', 'update')}, strict=False)
    net.eval()
    half(net.transformer)
    vocoder = infer.load_vocoder('vocos', is_local=True, local_path=str(model('charactr--vocos-mel-24khz')), device='cpu')
    wave, rate = sf.read(card / 'f5_catts_samples/caf_07803/caf_07803_ref.wav', dtype='float32')
    said = re.search(r'Reference Prompt 1[^|]*\|\s*\*(.+?)\*\s*\|', (card / 'README.md').read_text())[1]  # what that clip says
    said = re.sub(r'2000$', 'dos mil', said) + '. '
    maker = S3Gen()
    maker.load_state_dict(load_file(model('ResembleAI--chatterbox') / 's3gen_v3.safetensors'))
    half(maker.flow.decoder.estimator)
    colour = ChatterboxVC(maker.eval(), 'cpu')
    colour.set_target_voice(REF)
    def say(text):  # a short sentence is said slower, or it runs its words together
        x, sr, _ = next(infer.infer_batch_process((torch.from_numpy(wave)[None], rate), said, [text], net, vocoder, nfe_step=cfg['steps'], cfg_strength=cfg['cfg'], speed=cfg['speed'] * min(1, .7 + len(text) / 100), progress=None, device='cpu'))
        with tempfile.NamedTemporaryFile(suffix='.wav') as f:
            sf.write(f.name, x, sr)
            return colour.generate(f.name)
else:
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    voice = ChatterboxMultilingualTTS.from_local(home / 'box' / lang, 'cpu')
    half(voice.s3gen.flow.decoder.estimator)
    voice.prepare_conditionals(REF)
    def say(text):  # an exclamation gets more life than a fact
        return voice.generate(text, language_id=lang, exaggeration=cfg['lively'] if '!' in text else cfg['calm'], cfg_weight=cfg['cfg'])
ears = WhisperModel(str(model('*whisper*')), device='cpu', compute_type='int8', cpu_threads=threads)
token = ears.hf_tokenizer
figures = [i for i in range(token.token_to_id('<|endoftext|>')) if any(c.isdigit() for c in token.decode([i]))]  # it writes numbers in words, as they are said


def sound(text):  # by ear, not by spelling: letters that sound alike become the same one
    t = ''.join(c for c in unicodedata.normalize('NFD', text.lower().replace('ñ', 'ny')) if c.isalpha())
    for a, b in (('qu', 'k'), ('ch', 'x'), ('tx', 'x'), ('ll', 'i'), ('y', 'i'), ('h', ''), ('v', 'b'), ('w', 'u'), ('z', 's'), ('ce', 'se'), ('ci', 'si'), ('c', 'k'), ('j', 'g'), ('gu', 'g')):
        t = t.replace(a, b)
    if lang == 'ca':
        t = t.replace('o', 'u').replace('e', 'a')
    return re.sub(r'(.)\1+', r'\1', t)


def trim(x):
    loud = np.where(np.abs(x) > .012)[0]
    return x[max(0, loud[0] - 400):loud[-1] + 1600]


def level(x):  # every clip as loud as the next
    return x * min(cfg['rms'] / np.sqrt((x[np.abs(x) > .005] ** 2).mean()), cfg['peak'] / np.abs(x).max())


def pauses(x):  # where it is quiet: (first, last) sample of each pause
    quiet = np.abs(x[:len(x) // 480 * 480]).reshape(-1, 480).max(1) < .012
    return [(m.start() * 480, m.end() * 480) for m in re.finditer('x+', ''.join('x' if q else ' ' for q in quiet))]


def judge(x, text):
    y = np.pad(librosa.resample(x.astype('float32'), orig_sr=RATE, target_sr=16000), 4800)
    heard = ' '.join(s.text.strip() for s in ears.transcribe(y, language=lang, beam_size=3, suppress_tokens=[-1, *figures])[0])
    want, got = sound(text), sound(heard)
    match = difflib.SequenceMatcher(None, want, got, autojunk=False)
    end = max((m.b + m.size for m in match.get_matching_blocks() if m.size > 1), default=0)
    extra = len(got) - end if len(got) > len(want) else 0  # letters after the last word: in a long sentence they hardly count, and yet they are nonsense
    miss = 1 - match.ratio() + (.2 if extra > 2 else 0)
    pace = abs(np.log2(len(x) / RATE / (.35 + .066 * len(re.sub(r'\W', '', text)))))  # much slower or quicker than usual
    gap = max((b - a for a, b in pauses(x)), default=0) / RATE
    return dict(score=round(float(miss + max(0, pace - .6) + max(0, gap - .8)), 3), heard=heard, x=x)


def best(x, text):  # after a sentence the voice may add an echo or a breath: without it, the take is often a good one
    take = judge(x, text)
    if take['score'] > .15:
        cuts = [c for c in pauses(x) if c[1] - c[0] >= 3840 and c[0] > 7200][:4]
        take = min([take, *(judge(trim(x[:a + 1200]), text) for a, _ in cuts)], key=lambda t: t['score'])
    return take


print(json.dumps({'ready': True}), file=answers)
for line in sys.stdin:
    job = json.loads(line)
    try:
        torch.manual_seed(job['seed'])
        take = best(level(trim(say(job['text']).squeeze(0).numpy())), job['text'])
        x = level(take.pop('x'))
        sf.write(job['out'], x, RATE, 'PCM_16')
        print(json.dumps({**take, 'seconds': round(len(x) / RATE, 2)}, ensure_ascii=False), file=answers)
    except Exception as e:  # one bad line never stops the rest
        print(json.dumps({'error': f'{type(e).__name__}: {e}'}, ensure_ascii=False), file=answers)
