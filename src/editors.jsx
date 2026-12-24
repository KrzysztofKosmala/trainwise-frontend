import React, { useState } from "react";
export function Sets({ initial, save, busy }) {
  const [error, fail] = useState("");
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const number = (name) =>
      data.get(name) === "" ? null : Number(data.get(name));
    const setsCount = number("setsCount"),
      targetMinReps = number("targetMinReps"),
      targetMaxReps = number("targetMaxReps");
    const valid = (n) => Number.isInteger(n) && n > 0 && n <= 2147483647;
    if (!valid(setsCount))
      return fail("Enter a whole number of sets greater than zero.");
    if (
      (targetMinReps !== null || targetMaxReps !== null) &&
      (!valid(targetMinReps) ||
        !valid(targetMaxReps) ||
        targetMinReps > targetMaxReps)
    )
      return fail(
        "Enter both rep targets, with the minimum first, or leave both blank.",
      );
    fail("");
    save({ setsCount, targetMinReps, targetMaxReps });
  }
  return (
    <form onSubmit={submit}>
      <div className="set">
        {[
          ["setsCount", "Sets"],
          ["targetMinReps", "Min reps"],
          ["targetMaxReps", "Max reps"],
        ].map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              name={key}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              defaultValue={initial?.[key] ?? (key === "setsCount" ? 3 : "")}
              placeholder="–"
            />
          </label>
        ))}
      </div>
      <small>
        The optional rep range applies to all sets. For exactly 12 reps, enter
        12 in both fields.
      </small>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="primary wide" disabled={busy}>
        {initial ? "Save sets" : "Add to workout"}
      </button>
    </form>
  );
}
