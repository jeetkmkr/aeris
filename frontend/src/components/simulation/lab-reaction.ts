import {
  CanvasTexture,
  Group,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Camera,
  Vector3,
} from "three";
import type { Walker } from "@/store/walking";

const lines = [
  ["What the $#&!?", "Who unplugged it?!", "My slides!", "Class, please!"],
  ["On it!", "All FOUR?!", "I just fixed it!", "Try it now?"],
  [
    "What the $#&!?",
    "My upload!",
    "Bro, my code!",
    "Wi-Fi?!",
    "I was at 99%!",
    "Not again!",
    "Hotspot, anyone?",
    "My deadline!",
    "Who did that?!",
    "Noooo!",
    "I hit submit!",
    "We're offline!",
  ],
];
export function speakerIds(ids: number[], round: number) {
  const groups = Math.ceil(ids.length / 5);
  return ids.filter((_, i) => i % groups === round % groups);
}
function caption(text: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#111521";
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(5, 5, 502, 106, 31);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(236, 109);
  ctx.lineTo(256, 141);
  ctx.lineTo(276, 109);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 60, 456);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(
    new SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sprite.renderOrder = 45;
  sprite.raycast = () => {};
  sprite.visible = false;
  return sprite;
}

// Short, locally synthesized vowel sounds. No microphone, recordings or speech queue.
function babble(ctx: AudioContext, at: number, voice: number) {
  const vowel = [
    [720, 1220],
    [390, 2060],
    [475, 890],
    [570, 1700],
  ];
  const pitch = [143, 203, 174, 245][voice % 4];
  const src = ctx.createOscillator(),
    gain = ctx.createGain();
  src.type = "sawtooth";
  gain.gain.value = 0;
  for (let i = 0; i < 2; i++) {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 5;
    src.connect(filter);
    filter.connect(gain);
    for (let k = 0; k < 5; k++)
      filter.frequency.setValueAtTime(
        vowel[(k + voice) % 4][i],
        at + k * 0.123,
      );
  }
  gain.connect(ctx.destination);
  for (let k = 0; k < 5; k++) {
    const t = at + k * 0.123,
      base = pitch * (1 + 0.14 * Math.sin(voice + k * 1.6));
    src.frequency.setValueAtTime(base, t);
    src.frequency.linearRampToValueAtTime(
      base * (k === 4 ? 0.74 : 1.2),
      t + 0.11,
    );
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.067, t + 0.018);
    gain.gain.linearRampToValueAtTime(0, t + 0.117);
  }
  src.start(at);
  src.stop(at + 0.62);
}
export function createReaction(
  parent: Group,
  help = false,
  panic = 0,
  wifi = false,
) {
  const wild = panic === 2;
  const duration = wild ? 1.18 : panic ? 1.75 : 2.15;
  const protests = [
    [
      wild ? "ALL THIRTY?!" : "The PCs too?!",
      "Class, stay calm!",
      "WHO DID THIS?!",
      "My entire lab!",
    ],
    ["I'm coming!", "One at a time!", "I need backup!", "Check the power!"],
    [
      "What the $#&!?",
      "MY CODE!!",
      "TA! HELP!",
      "I DIDN'T SAVE!",
      "BROOO!",
      "My assignment!",
      "NOT AGAIN!",
      "Who did that?!",
      ...(wild
        ? ["EVERY PC?!", "WE'RE COOKED!"]
        : ["TA! My PC!", "No free seats?!"]),
      ...(wifi ? ["Wi-Fi too?!"] : []),
    ],
  ];
  const dialogue = [
    ["TA! Help!"],
    ["I'm here!", "Did you save?", "Let's fix it!"],
    ["TA! My PC!", "It just died!", "My assignment!", "What the $#&!?"],
  ];

  const sprites = (help ? dialogue : panic ? protests : lines).map((group, i) =>
    group.map((t) => caption(t, ["#ffb454", "#65defc", "#ff788c"][i])),
  );
  const all = sprites.flat();
  parent.add(...all);
  let time = 0,
    nextSound = 0,
    ctx: AudioContext | undefined,
    blocked = false;
  const pos = new Vector3();
  function quiet() {
    if (ctx) {
      void ctx.close().catch(() => {});
      ctx = undefined;
    }
    nextSound = 0;
  }
  function visibility() {
    if (document.hidden) quiet();
  }
  document.addEventListener("visibilitychange", visibility);
  function frame(
    people: Walker[],
    dt: number,
    camera: Camera,
    width: number,
    sound: boolean,
    caller = -1,
    chat = 0,
    helping = false,
    stranded?: ReadonlySet<number>,
  ) {
    all.forEach((s) => {
      s.visible = false;
    });
    const ids = people
      .filter(
        (p) =>
          p.progress > 0 &&
          p.z > -5.92 &&
          (panic !== 1 || stranded?.has(p.id)) &&
          (!help || p.id === caller || (helping && p.id === 1)),
      )
      .map((p) => p.id);
    if (!ids.length) {
      time = 0;
      quiet();
      return 0;
    }
    time += dt;

    const round = Math.floor(time / duration);
    const turn = Math.floor(chat / 1.6);
    const who = help
      ? [helping && turn % 2 === 0 ? 1 : caller]
      : speakerIds(ids, round);
    if (panic === 1 && !wifi && caller >= 2) {
      const speaker = caller;
      if (ids.includes(speaker) && !who.includes(speaker)) who.push(speaker);
    }
    const used: { x: number; y: number }[] = [];
    for (const [i, id] of who.entries()) {
      const p = people[id],
        role = Math.min(2, id),
        pool = sprites[role];
      const cycle = Math.floor(round / Math.ceil(ids.length / 5));
      const bubble =
        pool[
          help
            ? (helping
                ? role === 1
                  ? Math.floor(turn / 2)
                  : 1 + Math.floor(turn / 2)
                : round) % pool.length
            : (id + i + cycle) % pool.length
        ];
      let sprite = bubble;
      if (sprite.visible) sprite = pool.find((s) => !s.visible) ?? sprite;
      const age =
        help && helping ? chat % 1.6 : time - round * duration - i * 0.055;
      if (age <= 0) continue;
      const span = MathUtilsClamp(
        134 / ("zoom" in camera ? Number(camera.zoom) : 60),
        1.18,
        2.35,
      );
      const scale = Math.min(1, age * 7, (duration - age - i * 0.055) * 7);
      sprite.scale.set(span * scale, span * 0.28125 * scale, 1);
      sprite.position.set(
        p.x,
        2.27 - 0.35 * p.sit + 0.035 * Math.sin(time * 4 + id),
        p.z,
      );
      for (let k = 0; k < 4; k++) {
        pos.copy(sprite.position);
        parent.localToWorld(pos);
        pos.project(camera);
        if (
          !used.some(
            (q) =>
              Math.abs(q.x - pos.x) < Math.min(2, (2.1 * 134) / width) &&
              Math.abs(q.y - pos.y) < 0.115,
          )
        )
          break;
        sprite.position.y += 0.54;
      }
      used.push({ x: pos.x, y: pos.y });
      sprite.visible = true;
    }
    if (!sound || document.hidden) quiet();
    else if (
      time >= nextSound &&
      !blocked &&
      typeof AudioContext !== "undefined"
    ) {
      try {
        ctx ??= new AudioContext();
        if (ctx.state === "suspended")
          void ctx.resume().catch(() => {
            blocked = true;
          });
        if (ctx.state === "running") {
          for (
            let i = 0;
            i < Math.min(help ? 1 : wild ? 4 : 3, ids.length);
            i++
          )
            babble(
              ctx,
              ctx.currentTime + 0.11 * i,
              help ? (who[0] === 1 ? 0 : 1) : round + i,
            );
          nextSound =
            time +
            (help
              ? 1.6
              : wild
                ? 0.83
                : panic
                  ? 1.12
                  : 1.32 + Math.random() * 0.7);
        } else nextSound = time + 0.4;
      } catch {
        blocked = true;
        quiet();
      }
    }
    return time;
  }
  return {
    frame,
    dispose() {
      document.removeEventListener("visibilitychange", visibility);
      quiet();
      parent.remove(...all);
      all.forEach((s) => {
        s.material.map?.dispose();
        s.material.dispose();
      });
    },
  };
}
function MathUtilsClamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}
