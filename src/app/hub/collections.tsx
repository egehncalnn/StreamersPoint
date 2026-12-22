import { Form, type T } from "./forms";
export function Collections({
  t,
  contacts,
  group,
}: {
  t: T;
  contacts: Record<string, unknown>[];
  group: string;
}) {
  const labels = Array.from(
    new Set(
      contacts.flatMap((x) =>
        x.kind === "favorite" ? (x.groups as string[]) : [],
      ),
    ),
  ).sort();
  const chosen = contacts.filter(
    (x) => x.kind === "favorite" && (x.groups as string[]).includes(group),
  );
  return (
    <section className="sheet stack">
      <b>{t("Private collections", "Özel koleksiyonlar")}</b>
      <small>
        {t(
          "Add up to 20 labels per favorite. The selected label appears in the page URL.",
          "Her favoriye en fazla 20 etiket ekleyebilirsin. Seçilen etiket sayfa adresinde görünür.",
        )}
      </small>
      <datalist id="savedGroups">
        {labels.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>
      <div className="row">
        <a className="btn" href="/hub?tab=contacts">
          {t("All", "Tümü")}
        </a>
        {labels.map((l) => (
          <a
            className={"btn " + (group === l ? "primary" : "")}
            key={l}
            href={"/hub?tab=contacts&group=" + encodeURIComponent(l)}
          >
            {l}
          </a>
        ))}
      </div>
      {chosen.length > 0 && (
        <a
          className="link"
          href={
            "/marketplace?saved=on&group=" +
            encodeURIComponent(group) +
            "&compare=" +
            chosen
              .slice(0, 3)
              .map((x) => x.handle)
              .join(",")
          }
        >
          {t(
            "View collection and compare the first three",
            "Koleksiyonu aç ve ilk üç yayıncıyı karşılaştır",
          )}{" "}
          →
        </a>
      )}
    </section>
  );
}
export function Labels({
  t,
  handle,
  groups,
}: {
  t: T;
  handle: string;
  groups: string[];
}) {
  return (
    <details>
      <summary>
        {t("Collections", "Koleksiyonlar")} · {groups.length}
      </summary>
      <div className="row">
        {groups.map((label) => (
          <Form
            key={label}
            op="ungroup"
            fields={{ handle, label }}
            back="/hub?tab=contacts"
            label={t("Remove", "Kaldır") + " · " + label + " ×"}
          />
        ))}
      </div>
      <Form
        op="group"
        fields={{ handle }}
        back="/hub?tab=contacts"
        label={t("Add to collection", "Koleksiyona ekle")}
      >
        <label>
          {t("New or existing collection", "Yeni veya mevcut koleksiyon")}
          <input name="label" required maxLength={42} list="savedGroups" />
        </label>
      </Form>
    </details>
  );
}
