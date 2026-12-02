import { createViewer } from "./viewer.js";
import { createSoftwareViewer } from "./software-viewer.js";

const $ = (id) => document.getElementById(id);
const make = (tag, text = "", className = "") => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
};
function button(text, action, style = "") {
  const el = make("button", text, style);
  el.addEventListener("click", action);
  return el;
}
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const normalize = (text) =>
  text.normalize("NFKC").toLowerCase().replace(/[._-]/g, " ").trim();
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage is optional. */
  }
};
const studioGroups={
 heart:['heart','arch of aorta'], brain:['brain','brainstem','cerebellum'],
 lungs:['left lung','right lung','trachea'], liver:['liver'], kidneys:['left kidney','right kidney'],
 eye:['left eye','right eye'], intestine:['small intestine','duodenum'], pancreas:['pancreas']
};
const quizRows = [
  ["left lung", "right lung", "heart", "trachea"],
  ["left femur", "right femur", "left tibia", "right tibia"],
  ["stomach", "liver", "spleen", "pancreas"],
  ["right kidney", "left kidney", "urinary bladder", "stomach"],
  ["cerebellum", "mandible", "left eye", "right eye"],
  ["right humerus", "left humerus", "right radius", "left ulna"],
  ["heart", "sternum", "trachea", "diaphragm"],
  ["mandible", "right clavicle", "left clavicle", "sternum"],
  ["right patella", "left patella", "right fibula", "left fibula"],
  ["liver", "spleen", "gallbladder", "stomach"],
];
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
async function start() {
  const resp = await fetch("./data/catalog.json");
  if (!resp.ok) throw Error("The anatomy catalog could not be loaded.");
  const data = await resp.json(),
    elements = new Map(data.elements.map((e) => [e.id, e]));
  const names = new Map(data.landmarks.map((a) => [a.name, a]));
  const records = new Map(
    [...data.elements, ...data.landmarks].map((a) => [a.id, a]),
  );
  const systems = new Map(data.systems.map((a) => [a.id, a]));
  const ids = (a) => a?.ids ?? (a ? [a.id] : []);
  const colors = new Map(data.systems.map((a) => [a.id, a.color]));
  const regions = [
    "whole body",
    ...new Set(data.landmarks.map((a) => a.region)),
  ];
  const regional = new Map(
    regions
      .slice(1)
      .map((r) => [
        r,
        new Set(data.landmarks.filter((a) => a.region === r).flatMap(ids)),
      ]),
  );
  // Include the rib cage as context for the thoracic landmarks.
  for (const e of elements.values())
    if (e.system === "skeleton" && /\brib\b|thoracic vertebra/i.test(e.name))
      regional.get("thorax").add(e.id);
  const prefKey = "anatomy-atlas:saved:v1",
    resumeKey = "anatomy-atlas:last:v1";
  const stored = read(prefKey, []),
    saved = new Set(
      Array.isArray(stored) ? stored.filter((k) => records.has(k)) : [],
    );
  let state,
    tab = "landmarks",
    limit = 45,
    history = [],
    viewer = null,
    failed = false,
    drawVersion = 0,
    quiz = null,
    loading = false;
  const defaults = () => ({
    region: "whole body",
    layers: new Set(["skeleton", "breathing", "heart"]),
    hidden: new Set(),
    extra: new Set(),
    only: null,
    selected: null,
  });
  const copy = (s) => ({
    ...s,
    layers: new Set(s.layers),
    hidden: new Set(s.hidden),
    extra: new Set(s.extra),
    only: s.only && new Set(s.only),
  });
  state = defaults();
  const change = (fn) => {
    history.push(copy(state));
    if (history.length > 25) history.shift();
    fn();
    refresh();
  };
  function switchRegion(r) {
    state = defaults();
    state.region = r;
    if (r !== "whole body")
      state.layers = new Set(
        [...regional.get(r)].map((id) => elements.get(id).system),
      );
  }
  const lessonKey = "anatomy-atlas:thorax-lesson:v1";
  let lesson = null;
  const leftLung = names.get("left lung");
  const rightLung = names.get("right lung");
  function visible() {
    if (lesson) {
      if (lesson.step === 0) return new Set(regional.get("thorax"));
      if (lesson.step === 1)
        return new Set([...leftLung.ids, ...rightLung.ids]);
      return new Set(leftLung.ids);
    }
    if (quiz) {
      return quiz.index < quiz.rows.length
        ? new Set(quiz.rows[quiz.index].choices.flatMap(ids))
        : new Set();
    }
    const scope = regional.get(state.region);
    return new Set(
      [...elements.values()]
        .filter(
          (e) =>
            !state.hidden.has(e.id) &&
            (state.only
              ? state.only.has(e.id)
              : state.extra.has(e.id) ||
                ((!scope || scope.has(e.id)) && state.layers.has(e.system))),
        )
        .map((e) => e.id),
    );
  }
  function selection() {
    if (lesson)
      return lesson.step === 2
        ? leftLung.ids
        : ids(records.get(lesson.preview));
    return quiz
      ? quiz.index < quiz.rows.length
        ? ids(quiz.rows[quiz.index].target)
        : []
      : ids(records.get(state.selected));
  }
  function frame() {
    if (!viewer) return;
    const current = visible();
    if (current.size) viewer.frame(current);
  }
  function select(a, focus) {
    if (quiz) return;
    state.selected = a.id;
    if (focus) {
      state.only = null;
      if (
        regional.has(state.region) &&
        !ids(a).every((id) => regional.get(state.region).has(id))
      )
        switchRegion("whole body");
      state.selected = a.id;
      for (const id of ids(a)) {
        state.hidden.delete(id);
        state.extra.add(id);
      }
    }
    const url = new URL(location.href);
    url.searchParams.set("part", a.id);
    url.searchParams.set("region", state.region);
    window.history.replaceState(null, "", url);
    save(resumeKey, { region: state.region, part: a.id });
    refresh();
    if (focus) viewer?.frame(ids(a));
  }
  function onPick(id) {
    if (lesson) {
      if (lesson.step === 1) answerLesson(id);
      return;
    }
    if (quiz) {
      // The model remains available to orbit while the learner chooses its highlighted name.
      return;
    }
    const inferred =
      tab === "all"
        ? null
        : data.landmarks
            .filter((a) => a.ids.includes(id))
            .sort((a, b) => a.ids.length - b.ids.length)[0];
    const item = inferred ?? elements.get(id);
    if (item) select(item, false);
  }
  function orient(view) {
    document
      .querySelectorAll("[data-view]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.view === view)),
      );
  }
  function fallback() {
    failed = true;
    $("fallback").hidden = false;
    $("host").parentElement.classList.add("failed");
    $("status").replaceChildren();
    $("quiz-open").disabled = true;
    if (quiz || lesson) {
      quiz = null;
      lesson = null;
      refresh();
    }
  }
  function startSoftware() {
    try {
      viewer = createSoftwareViewer($("host"), data, onPick, orient);
      $("render-mode").hidden = false;
      return true;
    } catch {
      fallback();
      return false;
    }
  }
  function onContextLost() {
    viewer?.destroy();
    viewer = null;
    if (startSoftware()) {
      refresh();
      frame();
    }
  }
  try {
    viewer = createViewer($("host"), data, onPick, orient, onContextLost);
  } catch {
    startSoftware();
  }
  async function paint() {
    const version = ++drawVersion;
    if (!viewer || failed) return;
    const shown = visible();
    if (!shown.size) {
      await viewer.show(shown, new Set());
      $("status").textContent = quiz
        ? ""
        : "No visible structures. Enable a layer or reset the view.";
      loading = false;
      return;
    }
    loading = true;
    const timer = setTimeout(() => {
      if (version === drawVersion) $("status").textContent = "Loading model…";
    }, 170);
    try {
      await viewer.show(shown, new Set(selection()));
      if (version === drawVersion) {
        $("status").textContent = "";
        loading = false;
      }
    } catch (error) {
      if (version === drawVersion) {
        loading = false;
        $("status").replaceChildren(
          "Model download failed. ",
          button("Retry", paint),
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }
  function updateList() {
    const key = normalize($("search").value);
    const options =
      tab === "saved"
        ? [...saved].map((id) => records.get(id))
        : tab === "all"
          ? data.elements
          : data.landmarks;
    const hits = options.filter(
      (a) =>
        !key ||
        normalize(
          [a.name, a.bn ?? "", a.aliases ?? "", a.id, a.sourceId ?? ""].join(
            " ",
          ),
        ).includes(key),
    );
    $("count").textContent = hits.length.toLocaleString();
    $("results").replaceChildren();
    if (!hits.length)
      $("results").append(
        make(
          "p",
          key
            ? "No matches in this list. Try All meshes for source names."
            : "Your saved structures will appear here.",
        ),
      );
    for (const a of hits.slice(0, limit)) {
      const el = button("", () => select(a, true));
      el.classList.toggle("active", state.selected === a.id);
      const dot = make("i", "", "dot");
      dot.style.background = colors.get(elements.get(ids(a)[0]).system);
      const wrap = make("span");
      wrap.append(make("strong", title(a.name)), make("small", a.bn ?? a.id));
      el.append(dot, wrap);
      $("results").append(el);
    }
    $("more").hidden = hits.length <= limit;
    document
      .querySelectorAll("[data-tab]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.tab === tab)),
      );
  }
  function detail() {
    const root = $("detail");
    root.replaceChildren(make("p", "Structure details", "kicker"));
    const a = records.get(state.selected);
    if (!a) {
      root.append(
        make("h2", "Explore the model"),
        make(
          "p",
          "Select a structure on the body or find it in the index.",
          "copy",
        ),
      );
      const resume = read(resumeKey, {}),
        previous = records.get(resume?.part);
      if (previous) {
        const bar = make("div", "", "actions");
        bar.append(
          button("Resume " + title(previous.name), () =>
            select(previous, true),
          ),
        );
        root.append(bar);
      }
      return;
    }
    const sys = [
      ...new Set(ids(a).map((id) => systems.get(elements.get(id).system).name)),
    ];
    root.append(
      make("h2", title(a.name)),
      make(
        "p",
        [
          a.bn,
          title(a.region ?? sys[0]),
          a.sourceId || a.id,
          ids(a).length + " mesh" + (ids(a).length === 1 ? "" : "es"),
        ]
          .filter(Boolean)
          .join(" · "),
        "copy",
      ),
    );
    const bar = make("div", "", "actions");
    const isolate = button(
      "Isolate",
      () => {
        change(() => {
          state.only = new Set(ids(a));
          for (const id of ids(a)) state.hidden.delete(id);
        });
        viewer?.frame(ids(a));
      },
      "primary",
    );
    bar.append(
      isolate,
      button("Hide", () =>
        change(() => {
          for (const id of ids(a)) state.hidden.add(id);
          state.selected = null;
        }),
      ),
      button("Focus", () => viewer?.frame(ids(a))),
      button(saved.has(a.id) ? "Remove bookmark" : "Bookmark", () => {
        if (saved.has(a.id)) saved.delete(a.id);
        else saved.add(a.id);
        save(prefKey, [...saved]);
        detail();
        updateList();
      }),
    );
    if (failed)
      for (const b of [...bar.children].slice(0, 3)) b.disabled = true;
    const subject = a.ids ? a.name : data.landmarks.find((row) =>
      row.ids.includes(a.id) && Object.values(studioGroups).some((related) => related.includes(row.name))
    )?.name;
    const specimen = Object.entries(studioGroups).find(([, related]) => related.includes(subject))?.[0];
    if (specimen) {
      const studio = make("a", "Explore in Organ Studio", "atlas-link");
      studio.href = "/#specimen=" + specimen;
      bar.append(studio);
    }
    root.append(bar);
  }
  function layerControls() {
    $("layer-list").replaceChildren();
    for (const sys of data.systems) {
      const label = make("label"),
        input = make("input");
      input.type = "checkbox";
      input.checked = state.layers.has(sys.id);
      const scope = regional.get(state.region);
      input.disabled =
        !!scope && ![...scope].some((id) => elements.get(id).system === sys.id);
      input.addEventListener("change", () =>
        change(() => {
          state.only = null;
          for (const id of [...state.extra])
            if (elements.get(id).system === sys.id) state.extra.delete(id);
          if (input.checked) {
            state.layers.add(sys.id);
            for (const id of [...state.hidden])
              if (elements.get(id).system === sys.id) state.hidden.delete(id);
          } else state.layers.delete(sys.id);
        }),
      );
      const dot = make("i", "", "dot");
      dot.style.background = sys.color;
      label.append(input, dot, sys.name);
      $("layer-list").append(label);
    }
  }
  function renderQuiz() {
    const root = $("quiz");
    root.replaceChildren();
    root.hidden = !quiz;
    if (!quiz) return;
    const header = make("div", "", "line");
    header.append(
      make("p", "Identification quiz", "kicker"),
      button("Exit quiz", endQuiz),
    );
    root.append(header);
    if (quiz.index === quiz.rows.length) {
      root.append(
        make("h2", "Score · " + quiz.score + " / " + quiz.rows.length),
        make("p", "Your first answer to each question counts.", "copy"),
      );
      return;
    }
    const q = quiz.rows[quiz.index];
    root.append(
      make("h2", "Name the highlighted structure"),
      make(
        "p",
        "Question " +
          (quiz.index + 1) +
          " of " +
          quiz.rows.length +
          " · Look for the mint-green structure.",
        "copy",
      ),
    );
    const bar = make("div", "", "actions");
    for (const a of q.choices) {
      const el = button(title(a.name), () => {
        if (q.answer || loading || $("status").textContent) return;
        q.answer = a.id;
        if (a.id === q.target.id) quiz.score++;
        renderQuiz();
      });
      el.disabled = !!q.answer;
      bar.append(el);
    }
    root.append(bar);
    if (q.answer) {
      root.append(
        make(
          "p",
          (q.answer === q.target.id ? "Correct. " : "Answer: ") +
            title(q.target.name) +
            " · " +
            q.target.bn,
          "copy",
        ),
      );
      const next = make("div", "", "actions");
      next.append(
        button(
          quiz.index === quiz.rows.length - 1 ? "See score" : "Next question",
          () => {
            quiz.index++;
            refresh();
            frame();
          },
          "primary",
        ),
      );
      root.append(next);
    }
  }
  function startQuiz() {
    if (failed) return;
    quiz = {
      index: 0,
      score: 0,
      rows: shuffle(quizRows).map((row) => ({
        target: names.get(row[0]),
        choices: shuffle(row.map((name) => names.get(name))),
        answer: null,
      })),
    };
    $("layers").hidden = true;
    $("layers-toggle").setAttribute("aria-expanded", "false");
    refresh();
    frame();
  }
  function endQuiz() {
    quiz = null;
    refresh();
    frame();
  }
  function answerLesson(id) {
    if (loading || !lesson) return;
    if (leftLung.ids.includes(id)) {
      lesson.step = 2;
      save(lessonKey, 2);
      refresh();
      frame();
    } else {
      lesson.feedback = "That is the right lung. Try the other lung.";
      renderLesson();
    }
  }
  function renderLesson() {
    const root = $("lesson");
    root.replaceChildren();
    root.hidden = !lesson;
    if (!lesson) return;
    const header = make("div", "", "line");
    header.append(
      make("p", "Thorax lesson · " + (lesson.step + 1) + " / 3", "kicker"),
      button("Exit lesson", () => {
        lesson = null;
        refresh();
        frame();
      }),
    );
    root.append(header);
    const bar = make("div", "", "actions");
    if (lesson.step === 0) {
      root.append(
        make("h2", "Look inside the rib cage"),
        make(
          "p",
          "Rotate the thorax and use Front to return to the anterior view. Then remove the surrounding structures to compare the lungs.",
          "copy",
        ),
      );
      bar.append(
        button(
          "Reveal the lungs",
          () => {
            lesson.step = 1;
            save(lessonKey, 1);
            refresh();
            frame();
          },
          "primary",
        ),
      );
    } else if (lesson.step === 1) {
      root.append(
        make("h2", "Find the left lung"),
        make(
          "p",
          "Tap the model’s left lung. For keyboard practice, preview the two shapes and check your selection.",
          "copy",
        ),
      );
      for (const [index, a] of lesson.options.entries()) {
        const candidate = button("Preview " + (index ? "B" : "A"), () => {
          lesson.preview = a.id;
          refresh();
        });
        candidate.setAttribute("aria-pressed", String(lesson.preview === a.id));
        bar.append(candidate);
      }
      const check = button(
        "Check selection",
        () => answerLesson(records.get(lesson.preview).ids[0]),
        "primary",
      );
      check.disabled = !lesson.preview;
      bar.append(check);
      if (lesson.feedback) root.append(make("p", lesson.feedback, "copy"));
    } else {
      root.append(
        make("h2", "Left lung · বাম ফুসফুস"),
        make(
          "p",
          "You identified the model’s left lung. Rotate the isolated structure, then finish the lesson.",
          "copy",
        ),
      );
      bar.append(
        button(
          "Finish lesson",
          () => {
            save(lessonKey, 3);
            lesson = null;
            refresh();
            frame();
          },
          "primary",
        ),
      );
    }
    root.append(bar);
  }
  $("lesson-open").onclick = () => {
    const savedStep = read(lessonKey, 0);
    lesson = {
      step: [1, 2].includes(savedStep) ? savedStep : 0,
      options: shuffle([leftLung, rightLung]),
      preview: null,
      feedback: "",
    };
    $("layers").hidden = true;
    $("layers-toggle").setAttribute("aria-expanded", "false");
    refresh();
    frame();
  };
  function refresh() {
    const inQuiz = !!quiz;
    $("quiz").hidden = !inQuiz;
    const studying = inQuiz || !!lesson;
    $("detail").hidden = studying;
    $("lesson-open").disabled = studying || failed;
    const progress = read(lessonKey, 0);
    $("lesson-open").querySelector("span").textContent =
      progress === 3
        ? "Repeat thorax lesson"
        : progress
          ? "Resume thorax lesson"
          : "Thorax lesson";
    document.querySelector(".library").inert = studying;
    $("region").disabled = studying;
    $("layers-toggle").disabled = studying || failed;
    $("quiz-open").disabled = studying || failed;
    $("undo").disabled = studying || !history.length;
    $("region").value = state.region;
    $("scene-title").textContent = lesson
      ? "Thorax lesson"
      : inQuiz
        ? "Study quiz"
        : title(state.region);
    if (!studying) {
      updateList();
      layerControls();
      detail();
    }
    renderQuiz();
    renderLesson();
    void paint();
  }
  for (const region of regions) {
    const option = make("option", title(region));
    option.value = region;
    $("region").append(option);
  }
  $("region").addEventListener("change", () => {
    const region = $("region").value;
    change(() => switchRegion(region));
    updateURL();
    frame();
  });
  $("layers-toggle").onclick = () => {
    $("layers").hidden = !$("layers").hidden;
    $("layers-toggle").setAttribute(
      "aria-expanded",
      String(!$("layers").hidden),
    );
  };
  function updateURL() {
    const url = new URL(location.href);
    url.searchParams.set("region", state.region);
    if (state.selected) url.searchParams.set("part", state.selected);
    else url.searchParams.delete("part");
    window.history.replaceState(null, "", url);
  }
  $("reset").onclick = () => {
    if (!quiz && !lesson) {
      change(() => switchRegion(state.region));
      updateURL();
    }
    frame();
  };
  $("undo").onclick = () => {
    if (history.length) {
      state = history.pop();
      refresh();
      updateURL();
      frame();
    }
  };
  $("in").onclick = () => viewer?.zoom(0.8);
  $("out").onclick = () => viewer?.zoom(1.25);
  $("quiz-open").onclick = startQuiz;
  $("search").oninput = () => {
    limit = 45;
    updateList();
  };
  $("more").onclick = () => {
    limit += 60;
    updateList();
  };
  document
    .querySelectorAll("[data-view]")
    .forEach((el) => (el.onclick = () => viewer?.orient(el.dataset.view)));
  document.querySelectorAll("[data-tab]").forEach(
    (el) =>
      (el.onclick = () => {
        tab = el.dataset.tab;
        limit = 45;
        updateList();
      }),
  );
  const params = new URLSearchParams(location.search),
    region = params.get("region")?.toLowerCase();
  if (regions.includes(region)) switchRegion(region);
  const part = params.get("part");
  const initial =
    records.get(part) ??
    data.landmarks.find((a) => part && a.aliases.split(" ").includes(part));
  if (initial) select(initial, true);
  else {
    refresh();
    frame();
  }
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) viewer?.destroy();
  });
}
$("credits-open").onclick = () => $("credits").showModal();
$("credits-close").onclick = () => $("credits").close();
start().catch((e) => {
  $("status").replaceChildren(
    e.message + " ",
    button("Reload", () => location.reload()),
  );
  console.error(e);
});
