# Voice engines

Set `voice` in `web-video.config.mjs`. Test it with `web-video say "One line of text."`.
Audio files are cached in `.web-video/voice/` by engine, voice, language, speed and text, so a
re-record only synthesizes changed lines. Everything runs on the local machine.

## none (default)

```js
voice: { provider: "none" }
```

No audio. Each scene lasts about `words / 2.6 + 0.3` seconds, so the pacing already fits a voice-over
recorded later. Subtitles and the script are still written.

## qwen3: natural narrator voice (Mac with Apple Silicon)

```js
voice: {
  provider: "qwen3",
  voice: "Male narrator from Buenos Aires, about 35, warm and clear voice, calm pace, friendly guide tone",
  lang: "spanish",
}
```

[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) through
[mlx-audio](https://github.com/Blaizzy/mlx-audio). You describe the voice in words; it is not a copy of
a real person. Write the description in English or in the narration language: age, gender, accent,
tone, pace.

- Needs `uv` (`brew install uv`). The first `say` installs mlx-audio and downloads two models
  (about 9 GB in `~/.cache/huggingface`). Later runs start in a few seconds.
- The first line designs the voice once and saves a reference clip in `.web-video/voice-refs/`.
  Every line after that uses this clip, so all scenes have the same voice. Change the description to
  get a new voice.
- `lang`: `spanish`, `english`, `portuguese`, `italian`, `french`, `german`, `japanese`, `korean`,
  `chinese`, `russian`.
- 16 GB of memory is enough.

## macOS built-in voice

No install, robotic but instant. List the voices with `say -v '?'`.

```js
voice: { provider: "command", command: "say -v Paulina -f - -o {out} --file-format=WAVE --data-format=LEI16@22050", ext: "wav" }
```

## Any command-line program

```js
voice: { provider: "command", command: "piper --model es_AR-daniela-high.onnx --output_file {out}", ext: "wav" }
```

Placeholders: `{out}` (quoted target file), `{outPath}` (unquoted, for use inside another quoted
string), `{voice}`, `{text}` (when `stdin: false`). The text goes in on stdin by default.

## Custom engine

```js
voice: {
  provider: {
    name: "my-tts",
    ext: "mp3",
    async synth({ text, out, voice, speed }) { /* write the audio file to `out` */ },
  },
}
```

Use this for any other engine or service. The rest of the pipeline does not change.

## Writing narration

- One idea per line. Use the words that are on the screen ("tap Continue").
- Match the app's language and form of address.
- Short lines keep scenes short. A line over about 20 words makes the viewer wait on a static screen.
