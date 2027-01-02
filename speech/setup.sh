#!/bin/bash
# Once, on the computer that records (docs/SPEECH.md, "Sargui's voice"): the voices and the recogniser, a fixed version of each, in
# ~/.cache/rvlabs-speech/sargui. About 12 GB, nothing in the repo. Needs uv (https://docs.astral.sh/uv/). Then: npm run speech -- ca
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
home=${RVLABS_SPEECH_CACHE:-$HOME/.cache/rvlabs-speech/sargui}
mkdir -p "$home" && cd "$home"
[ -x chatter/bin/python ] || uv venv -q --python 3.11 chatter
VIRTUAL_ENV=$home/chatter uv pip install -q --no-deps --index https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match -r "$here/requirements.txt"
HF_HOME=$home/hf HF_HUB_DISABLE_TELEMETRY=1 chatter/bin/python -I - <<'PY'
from pathlib import Path
from huggingface_hub import snapshot_download
def get(repo, version, *only):
    return Path(snapshot_download(repo, revision=version, allow_patterns=list(only) or None))
box = get('ResembleAI/chatterbox', '5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18', 've.pt', 's3gen_v3.*', 'conds.pt', 't3_mtl23ls_v3.safetensors', 'grapheme_mtl_merged_expanded_v1.json', 'Cangjie5_TC.json')
spain = get('ResembleAI/Chatterbox-Multilingual-es-es', '7262b364e3222ba9446c9289e7485eadc47ed902', 't3_es_es.safetensors')
get('BSC-LT/F5-CaTTS', '71aca8ca205811edc24a541e929c9a24eb018dc1', 'Small/*', 'README.md', 'f5_catts_samples/caf_07803/caf_07803_ref.wav')
get('charactr/vocos-mel-24khz', '0feb3fdd929bcd6649e0e7c5a688cf7dd012ef21')
get('mobiuslabsgmbh/faster-whisper-large-v3-turbo', '0a363e9161cbc7ed1431c9597a8ceaf0c4f78fcf')
# The package looks for the names of an older version: the same folder for each language, with its own text model.
for lang, text in (('es', spain / 't3_es_es.safetensors'), ('en', box / 't3_mtl23ls_v3.safetensors')):
    folder = Path('box', lang)
    folder.mkdir(parents=True, exist_ok=True)
    for name, file in (('ve.pt', box / 've.pt'), ('s3gen.pt', box / 's3gen_v3.pt'), ('conds.pt', box / 'conds.pt'), ('Cangjie5_TC.json', box / 'Cangjie5_TC.json'),
                       ('grapheme_mtl_merged_expanded_v1.json', box / 'grapheme_mtl_merged_expanded_v1.json'), ('t3_mtl23ls_v2.safetensors', text)):
        (folder / name).unlink(missing_ok=True)
        (folder / name).symlink_to(file.resolve())
import imageio_ffmpeg
Path('bin').mkdir(exist_ok=True)
Path('bin/ffmpeg').unlink(missing_ok=True)
Path('bin/ffmpeg').symlink_to(imageio_ffmpeg.get_ffmpeg_exe())
PY
echo "ready in $home: npm run speech -- <es|ca|en>"
