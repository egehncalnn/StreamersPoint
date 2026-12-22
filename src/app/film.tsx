"use client";
import { useText as useLocaleText } from "@/app/language";
import { useText } from "@/app/language";
import { useAudience } from "./audience";
import { useEffect, useRef } from "react";
import {
  Play,
  Pause,
  ArrowDown,
  ArrowUpRight,
  ChevronsDown,
  RotateCcw,
} from "lucide-react";
import { renderer, ease, clamp } from "./scene";
import "./film.css";
export function Film({ tr, signed }: { tr: boolean; signed: boolean }) {
  const spText = useLocaleText(false);
  const ref = useRef<HTMLElement>(null);
  const t = useText(tr);
  useEffect(() => {
    const section = ref.current!,
      canvas = section.querySelector("canvas")!,
      hero = section.querySelector<HTMLElement>(".storyIntro")!,
      outro = section.querySelector<HTMLElement>(".storyEnd")!,
      meter = section.querySelector<HTMLElement>(".filmTrack i")!;
    const seek = section.querySelector<HTMLInputElement>(".filmTrack input")!;
    const logo = new Image(),
      render = renderer(canvas, logo);
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0,
      visible = true,
      progress = -1,
      w = 0,
      h = 0,
      ratio = 1;
    const play = section.querySelector<HTMLButtonElement>(".filmPlay")!;
    let playing = false,
      lastTime = 0,
      gameTime = 0,
      lastPaint = 0,
      position = 0;
    const stop = () => {
      playing = false;
      play.setAttribute("aria-pressed", "false");
      play.setAttribute("aria-label", spText("Play film", "Filmi oynat"));
    };
    const show = (el: HTMLElement, n: number, y: number) => {
      el.style.opacity = String(n);
      el.style.transform = "translate3d(0," + y + "px,0)";
      el.inert = n < 0.4;
    };
    const frame = (now: number) => {
      request = 0;
      if (!visible || !w || !h) return;
      const dt = Math.min(65, now - (lastTime || now));
      lastTime = now;
      if (playing && !mq.matches) {
        position = clamp(position + dt / 11500);
        window.scrollTo({
          top: section.offsetTop + position * (section.offsetHeight - h),
          behavior: "instant",
        });
        if (position >= 1) stop();
      }
      const box = section.getBoundingClientRect(),
        p = mq.matches ? 0 : clamp(-box.top / Math.max(1, box.height - h));
      const idle = !mq.matches && p < 0.11 && gameTime < 4.5;
      if (playing || idle) update();
      if (idle) gameTime = Math.min(4.5, gameTime + dt / 1000);
      if (progress === p && (!idle || now - lastPaint < 32)) return;
      lastPaint = now;
      render(p, w, h, ratio, mq.matches ? 0 : gameTime);
      if (progress === p) return;
      progress = p;
      const exit = ease(0.035, 0.19, p),
        enter = ease(0.78, 0.925, p);
      show(hero, 1 - exit, -exit * 50);
      show(outro, enter, (1 - enter) * 34);
      meter.style.transform = "scaleX(" + p + ")";
      seek.value = String(Math.round(p * 1000));
      seek.setAttribute("aria-valuetext", Math.round(p * 100) + "%");
      section.dataset.part = p < 0.21 ? "0" : p < 0.61 ? "1" : "2";
      section
        .querySelectorAll(".spChapters button")
        .forEach((b, i) =>
          b.setAttribute(
            "aria-current",
            String(i === Number(section.dataset.part)),
          ),
        );
    };
    const update = () => {
      if (!request && visible) request = requestAnimationFrame(frame);
    };
    const toggle = () => {
      if (playing) {
        stop();
        return;
      }
      if (mq.matches) return;
      position = progress > 0.995 ? 0 : Math.max(0, progress);
      lastTime = performance.now();
      playing = true;
      play.setAttribute("aria-pressed", "true");
      play.setAttribute("aria-label", spText("Pause film", "Filmi duraklat"));
      update();
    };
    const interrupt = (event: Event) => {
      if (
        event.target instanceof Node &&
        play.contains(event.target) &&
        event.type !== "wheel"
      )
        return;
      if (playing) stop();
    };
    const events = [
      "pointerdown",
      "wheel",
      "touchstart",
      "keydown",
      "visibilitychange",
    ];
    for (const event of events)
      document.addEventListener(event, interrupt, { passive: true });
    const scrub = () => {
      stop();
      if (!mq.matches)
        window.scrollTo({
          top:
            section.offsetTop +
            (Number(seek.value) / 1000) * (section.offsetHeight - h),
          behavior: "instant",
        });
    };
    seek.addEventListener("input", scrub);
    play.addEventListener("click", toggle);
    const resize = () => {
      if (mq.matches) stop();
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      ratio = Math.min(
        2,
        devicePixelRatio,
        Math.sqrt(3200000 / Math.max(1, w * h)),
      );
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      progress = -1;
      update();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) update();
      else stop();
    });
    const ro = new ResizeObserver(resize);
    io.observe(section);
    ro.observe(canvas);
    logo.onload = () => {
      progress = -1;
      update();
    };
    logo.src = "/sp.jpg";
    resize();
    window.addEventListener("scroll", update, { passive: true });
    mq.addEventListener("change", resize);
    return () => {
      seek.removeEventListener("input", scrub);
      play.removeEventListener("click", toggle);
      for (const event of events)
        document.removeEventListener(event, interrupt);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", update);
      mq.removeEventListener("change", resize);
      cancelAnimationFrame(request);
      logo.onload = null;
    };
  }, [tr]);
  const [brand, choose] = useAudience();
  const join = signed
    ? "/hub"
    : "/access?mode=register&role=" + (brand ? "brand" : "creator");
  return (
    <section
      ref={ref}
      id="story"
      data-part="0"
      className="story"
      aria-label={t("Inside StreamersPoint", "StreamersPoint'in içinde")}
    >
      <div className="storyScreen">
        <canvas aria-hidden="true" />
        <div className="wrap storyIntro">
          <div
            className="audience16"
            role="group"
            aria-label={t("Choose your role", "Rolünü seç")}
          >
            <button
              type="button"
              aria-pressed={!brand}
              onClick={() => choose(false)}
            >
              {t("Creators", "Yayıncılar")}
            </button>
            <button
              type="button"
              aria-pressed={brand}
              onClick={() => choose(true)}
            >
              {t("Brands", "Markalar")}
            </button>
          </div>
          <h1 key={String(brand)} aria-live="polite">
            {brand
              ? t("Find a creator", "Markana")
              : t("Find a sponsor", "Yayınına")}
            <br />
            <em>
              {brand
                ? t("for your brand.", "yayıncı bul.")
                : t("for your stream.", "sponsor bul.")}
            </em>
          </h1>
          <p>
            {brand
              ? t(
                  "Compare Kick channels by language, content and audience. Send an offer to your shortlist.",
                  "Kick kanallarını yayın dili, içerik ve izleyici kitlesine göre karşılaştır. Seçtiğin yayıncılara teklif gönder.",
                )
              : t(
                  "Connect your Kick channel. See what each campaign pays and what the brand expects before you apply.",
                  "Kick kanalını bağla. Başvurmadan önce kampanyanın ücretini ve markanın senden ne istediğini gör.",
                )}
          </p>
          <div className="filmActions">
            <a className="btn primary" href={join}>
              {signed
                ? t("Workspace", "Panelim")
                : brand
                  ? t("Join as a brand", "Marka olarak katıl")
                  : t("Join as a creator", "Yayıncı olarak katıl")}
              <ArrowUpRight size={18} />
            </a>
            <a href={brand ? "/demo" : "/demo?role=creator"}>
              {t("Try a campaign", "Kampanyayı dene")}
              <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
        <div className="storyEnd" inert>
          <div className="filmTag">
            {t("Creators × Brands", "Yayıncılar × Markalar")}
          </div>
          <h2>StreamersPoint</h2>
          <a className="btn primary" href="#explore">
            {t("Explore the network", "Ağı keşfet")}
            <ArrowDown size={17} />
          </a>
        </div>
        <div
          className="spChapters"
          role="group"
          aria-label={t("Film chapters", "Film bölümleri")}
        >
          {[
            t("Studio", "Stüdyo"),
            t("Focus", "Odak"),
            t("Network", "Yayıncı ağı"),
          ].map((title, i) => (
            <button
              key={title}
              type="button"
              onClick={() => {
                const el = ref.current!,
                  seek =
                    el.querySelector<HTMLInputElement>(".filmTrack input")!;
                seek.value = String([0, 420, 940][i]);
                seek.dispatchEvent(new Event("input"));
              }}
            >
              {title}
            </button>
          ))}
        </div>
        <div className="filmNav wrap">
          <button
            type="button"
            className="filmPlay"
            aria-label={t("Play film", "Filmi oynat")}
            aria-pressed="false"
          >
            <Play size={14} fill="currentColor" />
            <Pause size={14} fill="currentColor" />
          </button>
          <div className="filmStep">
            <ChevronsDown size={19} />
            <span>{t("Scroll to watch", "İzlemek için kaydır")}</span>
            <span>{t("Through the eye", "Gözün içinden")}</span>
            <span>{t("The network", "Yayıncı ağı")}</span>
          </div>
          <div className="filmTrack">
            <input
              type="range"
              min={0}
              max={1000}
              step={1}
              defaultValue={0}
              aria-label={t("Film position", "Film konumu")}
            />
            <i />
          </div>
          <a className="filmSkip" href="#explore">
            {t("Skip intro", "Girişi geç")}
            <ArrowDown size={15} />
          </a>
          <a className="filmReplay" href="#story">
            {t("Replay", "Başa dön")}
            <RotateCcw size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}
