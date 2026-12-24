import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Dumbbell,
  Layers,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Trash2,
  ArrowLeft,
  ListPlus,
  Search,
  X,
  UserRound,
  LibraryBig,
  Zap,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { api, entries, workouts, login, demo, token } from "./api";
import { Sets } from "./editors";

const tabs = [
  ["Plans", Layers],
  ["Exercises", Dumbbell],
  ["Profile", UserRound],
];
const photos = [
  "1534438327276-14e5300c3a48",
  "1581009146145-b5ef050c2e1e",
  "1518611012118-696072aa579a",
  "1538805060514-97d9cc17730c",
];
const labels = {
  CHEST: "Chest",
  BACK: "Back",
  SHOULDERS: "Shoulders",
  ELBOW_FLEXORS: "Biceps",
  TRICEPS: "Triceps",
  QUADRICEPS: "Quadriceps",
  HAMSTRINGS: "Hamstrings",
  GLUTES: "Glutes",
  ABS: "Abs",
  CALVES: "Calves",
};
const muscles = (list) => list.map((x) => labels[x] || x).join(" · ");
const brand = (
  <strong className="brand">
    <svg width="37" height="32" viewBox="0 0 42 32" fill="#3454ff">
      <path d="M0 3h42l-4 8H0zM11 14h10l-8 16H3zm14 0h10l-8 16H17z" />
    </svg>
    trainwise
  </strong>
);

function Catalog({ list, select }) {
  const [query, search] = useState(""),
    [group, filter] = useState("");
  const shown = list.filter(
    (x) =>
      x.name.toLowerCase().includes(query.toLowerCase().trim()) &&
      (!group || x.primaryMuscleGroups.includes(group)),
  );
  return (
    <>
      <div className="search">
        <Search />
        <input
          placeholder="Search exercises"
          aria-label="Search exercises"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="chips">
        {["", ...new Set(list.flatMap((x) => x.primaryMuscleGroups))].map(
          (x) => (
            <button
              key={x}
              className={x === group ? "primary" : ""}
              onClick={() => filter(x)}
            >
              {labels[x] || x || "All"}
            </button>
          ),
        )}
      </div>
      <p>Results ({shown.length})</p>
      <div className="list">
        {shown.map((x) => (
          <button className="row" key={x.id} onClick={() => select(x)}>
            <i>
              <Dumbbell />
            </i>
            <span>
              {x.name}
              <small>{muscles(x.primaryMuscleGroups)}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
    </>
  );
}
function Modal({ title, close, children }) {
  const ref = React.useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function setGoal({ setsCount: n, targetMinReps: min, targetMaxReps: max }) {
  return (
    "Sets · " +
    n +
    (min == null ? "" : " × " + (min === max ? min : min + "–" + max) + " reps")
  );
}
function App() {
  const [user, setUser] = useState(),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  const [plans, setPlans] = useState([]),
    [catalog, setCatalog] = useState([]),
    [days, setDays] = useState([]),
    [items, setItems] = useState([]);
  const [tab, setTab] = useState(0),
    [plan, setPlan] = useState(),
    [day, setDay] = useState(),
    [picker, pick] = useState(false);
  const [modal, show] = useState(),
    [recent, pin] = useState();
  const [notice, notify] = useState("");
  async function run(task) {
    if (busy) return;
    lock(true);
    fail("");
    try {
      await task();
    } catch (err) {
      fail(err.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    run(async () => {
      const data = await api("training-plans");
      const me = await api("me").catch(() => ({ authorities: [] }));
      setPlans(data);
      setUser(me);
    });
  }, []);
  useEffect(() => {
    const t = setTimeout(() => notify(""), 2500);
    return () => clearTimeout(t);
  }, [notice]);
  function reset() {
    setPlan();
    setDay();
    pick(false);
    show();
    fail("");
    window.scrollTo(0, 0);
  }
  async function loadCatalog() {
    if (!catalog.length) setCatalog(await api("exercises"));
  }
  function go(n) {
    run(async () => {
      if (n === 1) await loadCatalog();
      reset();
      setTab(n);
    });
  }
  function openPlan(p) {
    run(async () => {
      setDays(await api(workouts(p.id)));
      setPlan(p);
      pin(p);
      window.scrollTo(0, 0);
    });
  }
  const path = day && entries(plan.id, day.id);
  function openDay(d) {
    run(async () => {
      const exercisePath = entries(plan.id, d.id);
      const exercises = await api(exercisePath);

      setItems(exercises);
      setDay(d);
      window.scrollTo(0, 0);
    });
  }
  function create(e) {
    e.preventDefault();
    const name = e.target.elements.title.value.trim();
    if (!name) return fail("Enter a name.");
    run(async () => {
      const item = await api(
        plan ? workouts(plan.id) : "training-plans",
        "POST",
        { name },
      );
      if (plan) {
        setDays([...days, item]);
        setItems([]);
        setDay(item);
      } else {
        setPlans([...plans, item]);
        setDays([]);
        setPlan(item);
        pin(item);
      }
      show();
    });
  }
  const featured = recent || plans[0];
  const issue = error && <p role="alert">{error}</p>;
  if (!user)
    return (
      <main className="welcome">
        <section>
          {brand}
          <h1>
            Your workout.
            <br />
            Your rhythm.
          </h1>
          {busy ? (
            <p>Connecting…</p>
          ) : (
            <>
              {issue}
              <p>Sign in in a new tab, then return here and reconnect.</p>
              <a
                className="primary"
                href={login}
                target="_blank"
                rel="noopener"
              >
                Sign in <ArrowUpRight />
              </a>
              <button onClick={() => location.reload()}>Reconnect</button>
              <a href="/?demo">
                Try demo <ArrowRight />
              </a>
            </>
          )}
        </section>
      </main>
    );
  const initials = (user.givenName?.[0] || "") + (user.familyName?.[0] || "");
  const close = () => {
    if (!busy) {
      show();
      fail("");
    }
  };
  const ex = modal?.exercise;
  return (
    <>
      <header>
        <div className="shell">
          {brand}
          {demo && (
            <a href="/" className="badge">
              Demo
            </a>
          )}
          <nav>
            {tabs.map(([name, Icon], n) => (
              <button
                key={n}
                aria-current={tab === n ? "page" : undefined}
                onClick={() => go(n)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <button
            className="avatar"
            aria-label="My account"
            onClick={() => go(2)}
          >
            {initials || <UserRound />}
          </button>
        </div>
      </header>
      <main className="shell">
        {busy && (
          <div role="status" className="loading">
            Loading…
          </div>
        )}
        {!modal && issue}
        {notice && (
          <div role="status" className="toast">
            {notice}
          </div>
        )}
        {tab === 0 && !plan && (
          <>
            <div className="line">
              <h1>My plans</h1>
              <button
                className="primary"
                onClick={() => show({ create: true })}
              >
                <Plus />
                New plan
              </button>
            </div>
            <section className="hero">
              <b>
                <Zap size={16} fill="currentColor" />
                {recent ? "Recently opened" : "Training plan"}
              </b>
              <h2>{featured?.name || "Start with a plan"}</h2>
              <button
                onClick={() =>
                  featured ? openPlan(featured) : show({ create: true })
                }
              >
                {featured ? "View workouts" : "Create your first plan"}
                <ArrowRight />
              </button>
            </section>
            <div className="columns">
              <section>
                <h2>
                  All plans <em>{plans.length}</em>
                </h2>
                <div className="list">
                  {plans.map((p, i) => (
                    <button
                      key={p.id}
                      className="row"
                      onClick={() => openPlan(p)}
                    >
                      <img alt="" src={"/" + photos[i % 4] + ".jpg"} />
                      <span>{p.name}</span>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                {!plans.length && <p>Your training plans will appear here.</p>}
              </section>
              <aside>
                <h2>Shortcuts</h2>
                <button className="row shortcut" onClick={() => go(1)}>
                  <i>
                    <LibraryBig />
                  </i>
                  <span>
                    Exercise library<small>Form and muscle groups</small>
                  </span>
                  <ArrowUpRight />
                </button>
                <button
                  className="row shortcut add"
                  onClick={() =>
                    show(plans.length ? { choose: true } : { create: true })
                  }
                >
                  <i>
                    <ListPlus />
                  </i>
                  <span>
                    {plans.length ? "New workout" : "First plan"}
                    <small>
                      {plans.length
                        ? "Add to an existing plan"
                        : "Start with a name"}
                    </small>
                  </span>
                  <ArrowUpRight />
                </button>
              </aside>
            </div>
          </>
        )}
        {tab === 0 && plan && (
          <section className="narrow">
            <button
              className="back"
              onClick={() => (picker ? pick(false) : day ? setDay() : reset())}
            >
              <ArrowLeft />
              {picker ? day.name : day ? plan.name : "My plans"}
            </button>
            <h1>{picker ? "Add exercise" : day?.name || plan.name}</h1>
            {picker ? (
              <Catalog
                list={catalog}
                select={(exercise) => show({ exercise })}
              />
            ) : (
              <>
                <div className="list">
                  {(day ? items : days).map((x, i) => (
                    <div className="row" key={x.id}>
                      <button
                        className="grow"
                        onClick={() => (day ? show({ entry: x }) : openDay(x))}
                      >
                        <i>{String(x.position ?? i + 1).padStart(2, "0")}</i>
                        <span>
                          {x.name}
                          {day && <small>{setGoal(x)}</small>}
                        </span>
                        <ChevronRight />
                      </button>
                      {day && (
                        <button
                          aria-label={"Remove " + x.name}
                          onClick={() => show({ remove: x })}
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  className="primary wide"
                  onClick={() =>
                    day
                      ? run(async () => {
                          await loadCatalog();
                          pick(true);
                        })
                      : show({ create: true })
                  }
                >
                  <Plus />
                  {day ? "Add exercise" : "Add workout"}
                </button>
              </>
            )}
          </section>
        )}
        {tab === 1 && (
          <section className="narrow">
            <h1>Exercise library</h1>
            <Catalog list={catalog} select={(exercise) => show({ exercise })} />
          </section>
        )}
        {tab === 2 && (
          <section className="narrow">
            <h1>Profile</h1>
            <section className="list profile">
              <h2>
                {[user.givenName, user.familyName].filter(Boolean).join(" ") ||
                  "Trainwise account"}
              </h2>
              <p>{user.authorities?.join(" · ")}</p>
              {user.subject && <small>{user.subject}</small>}
              {demo ? (
                <>
                  <p>Demo data stays in this browser.</p>
                  <a className="primary" href="/">
                    Back to sign-in
                  </a>
                </>
              ) : (
                <button
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      const r = await fetch("/logout", {
                        method: "POST",
                        headers: { "X-XSRF-TOKEN": token() },
                        redirect: "manual",
                      });
                      if (r.status >= 400)
                        throw Error("Could not sign out. Try again.");
                      location.reload();
                    })
                  }
                >
                  Sign out
                </button>
              )}
            </section>
          </section>
        )}
      </main>
      {modal && (
        <Modal
          title={
            modal.choose
              ? "Choose a plan"
              : ex?.name ||
                modal.entry?.name ||
                (modal.remove
                  ? "Remove exercise?"
                  : plan
                    ? "New workout"
                    : "New plan")
          }
          close={close}
        >
          {modal.choose &&
            plans.map((p) => (
              <button
                key={p.id}
                disabled={busy}
                className="row"
                onClick={() =>
                  run(async () => {
                    setDays(await api(workouts(p.id)));
                    setPlan(p);
                    pin(p);
                    show({ create: true });
                  })
                }
              >
                <span>{p.name}</span>
                <ChevronRight />
              </button>
            ))}
          {modal.create && (
            <form onSubmit={create}>
              <input
                autoFocus
                aria-label="Name"
                name="title"
                placeholder={plan ? "e.g. Push" : "e.g. Strength plan"}
                required
              />
              <button disabled={busy} className="primary wide">
                Create
              </button>
            </form>
          )}
          {ex && (
            <>
              <b>{muscles(ex.primaryMuscleGroups)}</b>
              {!!ex.secondaryMuscleGroups.length && (
                <small>Secondary · {muscles(ex.secondaryMuscleGroups)}</small>
              )}
              <p lang="en">{ex.instructions}</p>
              {ex.movementPatternCode && (
                <small>{ex.movementPatternCode.replaceAll("_", " ")}</small>
              )}
              {picker &&
                (items.some((item) => item.exerciseId === ex.id) ? (
                  <p>
                    This exercise is already in your workout. Edit its sets in
                    the exercise list.
                  </p>
                ) : (
                  <Sets
                    busy={busy}
                    save={(values) =>
                      run(async () => {
                        const added = await api(path, "POST", {
                          exerciseId: ex.id,
                          ...values,
                        });
                        setItems([...items, { ...added, name: ex.name }]);
                        pick(false);
                        show();
                        notify("Exercise added");
                        window.scrollTo(0, 0);
                      })
                    }
                  />
                ))}
            </>
          )}
          {modal.remove && (
            <>
              <p>
                {modal.remove.name} and its sets will be removed only from “
                {day.name}”.
              </p>
              <button
                disabled={busy}
                className="danger wide"
                onClick={() =>
                  run(async () => {
                    await api(path + "/" + modal.remove.id, "DELETE");
                    setItems(items.filter((x) => x.id !== modal.remove.id));
                    show();
                    notify("Exercise removed");
                  })
                }
              >
                Remove from workout
              </button>
            </>
          )}
          {modal.entry && (
            <Sets
              initial={modal.entry}
              busy={busy}
              save={(sets) =>
                run(async () => {
                  const id = modal.entry.id;
                  const result = await api(
                    path + "/" + id + "/sets",
                    "PUT",
                    sets,
                  );
                  setItems(
                    items.map((item) =>
                      item.id === id ? { ...item, ...result } : item,
                    ),
                  );
                  show();
                  notify("Sets saved");
                })
              }
            />
          )}
          {issue}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
