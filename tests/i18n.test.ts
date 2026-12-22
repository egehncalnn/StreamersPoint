import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { hasMessage, translator } from "../src/lib/languages";
import { mailView } from "../src/lib/mail-view";
test("Static interface translations and brand integrity", () => {
  const keys = new Set<string>();
  for (const f of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(f)) continue;
    const ast = ts.createSourceFile(
      f,
      readFileSync("src/" + f, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function walk(n: ts.Node) {
      if (
        ts.isCallExpression(n) &&
        ["t", "spText", "input", "choose", "translate"].includes(
          n.expression.getText(),
        )
      ) {
        const index = ["input", "choose"].includes(n.expression.getText())
          ? 1
          : 0;
        const x = n.arguments[index],
          y = n.arguments[index + 1];
        if (
          x &&
          y &&
          ts.isStringLiteralLike(x) &&
          ts.isStringLiteralLike(y) &&
          /[a-z]/i.test(x.text)
        )
          keys.add(x.text);
      }
      ts.forEachChild(n, walk);
    }
    walk(ast);
  }
  console.log(keys.size, "static interface strings");
  assert.deepEqual(
    [...keys].filter((k) => !hasMessage(k)),
    [],
  );
  for (const lang of ["de", "es", "pt"])
    for (const key of keys) {
      const value = translator(lang)(key, "");
      assert.ok(value.trim() && !/[▁�]/.test(value), lang + " " + key);
      if (/Kick/i.test(key)) assert.match(value, /Kick/i, key);
    }
});
test("Verification, reset and deletion emails in every additional locale", () => {
  for (const lang of ["de", "es", "pt"])
    for (const subject of [
      "Verify email",
      "Reset password",
      "Confirm permanent deletion",
      "New browser",
    ]) {
      const html = mailView(
        subject,
        "https://sp.example.test/action",
        "https://sp.example.test",
        false,
        lang,
      );
      assert.ok(
        html.includes('lang="' + lang + '"') &&
          html.includes('href="https://sp.example.test/action"') &&
          !html.includes("Keep this link private"),
      );
    }
});
