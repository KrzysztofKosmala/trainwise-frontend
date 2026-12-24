const catalog = fetch("/catalog.json").then((r) => r.json());
const uuid = () => crypto.randomUUID();
const key = "trainwise-demo-v1";
function seed(all) {
  const data = {
    me: { givenName: "Alex", familyName: "Nowak", authorities: ["Demo"] },
    "training-plans": [
      { id: "1", name: "Push Pull Legs" },
      { id: "2", name: "Full Body" },
      { id: "3", name: "Home workout" },
    ],
  };
  [
    ["Push", "Pull", "Legs"],
    ["Full Body A", "Full Body B"],
    ["Bodyweight"],
  ].forEach((days, i) => {
    const path = "training-plans/" + (i + 1) + "/workouts";
    data[path] = days.map((name, j) => {
      const id = uuid();
      const indices =
        i === 2
          ? [35, 33, 36]
          : [
              [35, 23, 26, 11],
              [15, 17, 18],
              [3, 7, 10],
            ][j];
      data[path + "/" + id + "/exercises"] = indices.map((index, k) => ({
        id: uuid(),
        exerciseId: all[index].id,
        name: all[index].name,
        position: k + 1,
        setsCount: 3,
        targetMinReps: null,
        targetMaxReps: null,
      }));
      return { id, name };
    });
  });
  return data;
}
export async function simulate(path, method = "GET", body) {
  const all = await catalog;
  const db = JSON.parse(localStorage.getItem(key)) || seed(all);
  const home = db["training-plans"].find((plan) => plan.id === "3");
  if (home?.name === "Trening w domu") home.name = "Home workout";
  const first = db["training-plans/3/workouts"]?.[0];
  if (first?.name === "Bez sprzętu") first.name = "Bodyweight";
  let result = db[path];
  if (method === "GET" && path.endsWith("/exercises")) {
    for (const item of result) {
      if (item.setsCount) continue;
      const old = db[path + "/" + item.id + "/sets"] || [];
      item.setsCount = old.length || 3;
      for (const field of ["targetMinReps", "targetMaxReps"])
        item[field] = old.every((s) => s[field] === old[0][field])
          ? (old[0]?.[field] ?? null)
          : null;
    }
  } else if (path === "exercises") result = all;
  else if (method === "POST") {
    result = { id: uuid(), ...body };
    if (body.exerciseId) {
      result.name = all.find((x) => x.id === body.exerciseId).name;
      result.position = (db[path].at(-1)?.position || 0) + 1;
    } else
      db[
        path +
          "/" +
          result.id +
          (path.endsWith("workouts") ? "/exercises" : "/workouts")
      ] = [];
    db[path].push(result);
  } else if (method === "DELETE") {
    const list = path.slice(0, path.lastIndexOf("/"));
    db[list] = db[list].filter((x) => x.id !== path.split("/").pop());
    delete db[path + "/sets"];
  } else if (method === "PUT") {
    const parts = path.split("/");
    const entryId = parts.at(-2);
    result = db[parts.slice(0, -2).join("/")].find((x) => x.id === entryId);
    Object.assign(result, body);
  }
  localStorage.setItem(key, JSON.stringify(db));
  return result;
}
