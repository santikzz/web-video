// Any local TTS program. Placeholders: {out} (target file, quoted), {outPath} (target file, not
// quoted, for use inside another quoted string), {voice}. The text goes in on stdin, or replaces
// {text} when stdin is false. Example for Piper:
//   { provider: "command", command: "piper --model es_AR-voice.onnx --output_file {out}", ext: "wav" }
import { spawn } from "node:child_process";

export function commandEngine({ command, stdin = true, ext = "wav" } = {}) {
  if (!command) throw new Error('voice.command is required for provider "command".');
  return {
    name: `command:${command.split(" ")[0]}`,
    ext,
    synth: ({ text, out, voice = "" }) =>
      new Promise((resolve, reject) => {
        const quoted = (v) => `"${String(v).replace(/"/g, '\\"')}"`;
        const line = command
          .replaceAll("{outPath}", out)
          .replaceAll("{out}", quoted(out))
          .replaceAll("{voice}", voice)
          .replaceAll("{text}", stdin ? "" : quoted(text));
        const child = spawn(line, { shell: true, stdio: ["pipe", "ignore", "pipe"] });
        let err = "";
        child.stderr.on("data", (d) => (err += d));
        child.on("error", reject);
        child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`TTS command failed (${code}): ${err.slice(-300)}`))));
        if (stdin) child.stdin.end(text);
        else child.stdin.end();
      }),
  };
}
