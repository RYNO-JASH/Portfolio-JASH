import { ABILITY_CARD_DATA as card } from "@/data/abilityCard";

// One print master for the CSS faces and WebGL textures.
export function printFace(
  canvas: HTMLCanvasElement,
  back: boolean,
  portrait?: HTMLImageElement,
) {
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas 2D artwork is unavailable");
  const ctx: CanvasRenderingContext2D = c;
  const family =
    getComputedStyle(document.documentElement).getPropertyValue(
      "--font-onest",
    ) || "sans-serif";
  const gold = ctx.createLinearGradient(0, 0, 800, 900);
  ["#987040", "#ffe7b2", "#bf965b", "#fff0c9", "#a67b46"].forEach((color, i) =>
    gold.addColorStop(i / 4, color),
  );
  const ink = "#fff4df";
  const paper = ctx.createRadialGradient(400, 390, 10, 400, 390, 720);
  paper.addColorStop(0, back ? "#432f39" : "#785765");
  paper.addColorStop(1, "#190f18");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 800, 1120);
  function label(
    value: string,
    y: number,
    size: number,
    weight = 500,
    x = 400,
    color: string | CanvasGradient = ink,
  ) {
    ctx.fillStyle = color;
    ctx.font = weight + " " + size + "px " + family;
    ctx.textAlign = x === 400 ? "center" : "left";
    ctx.fillText(value, x, y, x === 400 ? 680 : 635);
  }
  ctx.strokeStyle = gold;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(38, 38, 724, 1044, 23);
  ctx.clip();
  // Celestial orbital rings & compass ticks (original JASH motif)
  ctx.globalAlpha = back ? 0.08 : 0.24;
  ctx.lineWidth = 1.25;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(400, back ? 590 : 502, 230 + i * 44, 230 + i * 44, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = back ? 0.12 : 0.34;
  for (let a = 0; a < 24; a++) {
    const theta = (a * Math.PI) / 12;
    const r1 = back ? 310 : 344;
    const r2 = r1 + (a % 3 === 0 ? 18 : 9);
    ctx.beginPath();
    ctx.moveTo(400 + Math.cos(theta) * r1, (back ? 590 : 502) + Math.sin(theta) * r1);
    ctx.lineTo(400 + Math.cos(theta) * r2, (back ? 590 : 502) + Math.sin(theta) * r2);
    ctx.stroke();
  }
  ctx.restore();
  if (!back) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(75, 855);
    ctx.arc(400, 502, 325, Math.PI, Math.PI * 2);
    ctx.lineTo(725, 855);
    ctx.closePath();
    ctx.fillStyle = "#231921";
    ctx.fill();
    ctx.clip();
    const light = ctx.createRadialGradient(400, 455, 0, 400, 480, 420);
    light.addColorStop(0, "#f4debe");
    light.addColorStop(1, "#785760");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 800, 900);
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 120; i++) {
      ctx.beginPath();
      ctx.arc(400, 501, 130 + i * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (portrait) ctx.drawImage(portrait, 100, 193, 600, 800);
    ctx.restore();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(75, 855);
    ctx.arc(400, 502, 325, Math.PI, Math.PI * 2);
    ctx.lineTo(725, 855);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(62, 854);
    ctx.arc(400, 502, 338, Math.PI, Math.PI * 2);
    ctx.lineTo(738, 854);
    ctx.stroke();
    label("A B I L I T Y    /    C A R D", 108, 24, 600, 400, gold);
    label(card.name, 977, 130, 650, 400, gold);
    label(card.identity, 1040, 39);
  } else {
    label(card.name, 165, 96, 650, 400, gold);
    label("T E C H N I C A L   F O C U S", 224, 25);
    card.categories.forEach(({ label: title, techTags }, i) => {
      const y = 281 + i * 196;
      ctx.beginPath();
      ctx.moveTo(80, y);
      ctx.lineTo(720, y);
      ctx.stroke();
      label(title, y + 73, 46, 600, 82, gold);
      label(techTags.join("  ·  "), y + 135, 39, 450, 82);
    });
  }
  for (const inset of [8, 18, 36]) {
    ctx.lineWidth = inset === 8 ? 10 : 2;
    ctx.beginPath();
    ctx.roundRect(
      inset,
      inset,
      800 - inset * 2,
      1120 - inset * 2,
      43 - inset * 0.6,
    );
    ctx.stroke();
  }
  for (const x of [50, 750])
    for (const y of [51, 1069]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#261820";
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#eed2a1";
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }
}
