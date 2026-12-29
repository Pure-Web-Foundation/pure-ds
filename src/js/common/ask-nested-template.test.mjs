import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM(`<!doctype html><html><body></body></html>`);
for (const name of ["window", "document", "Node", "NodeFilter", "Element", "DocumentFragment", "HTMLElement"]) {
  if (globalThis[name] === undefined) globalThis[name] = dom.window[name];
}

const { fragmentFromTemplateLike, parseFragment } = await import("./common.js");

// Minimal stand-in for a Lit TemplateResult / PDS tagged template result.
function tpl(strings, ...values) {
  return { _$litType$: 1, strings, values };
}

test("nested tagged templates from map() render as markup", () => {
  const items = ["Foo", "Bar", "Qox"];
  const result = tpl(
    ["<form>", "</form>"],
    items.map((i) => tpl(['<label><input name="reasons" value=', '><span>', '</span></label>'], i, i))
  );
  const frag = fragmentFromTemplateLike(result);
  const host = document.createElement("div");
  host.appendChild(frag);
  assert.equal(host.querySelectorAll("label").length, 3);
  assert.deepEqual(
    [...host.querySelectorAll("input")].map((el) => el.getAttribute("value")),
    ["Foo", "Bar", "Qox"]
  );
  assert.deepEqual([...host.querySelectorAll("span")].map((el) => el.textContent), ["Foo", "Bar", "Qox"]);
  assert.ok(!host.textContent.includes("[object Object]"));
});

test("a directly nested tagged template renders as markup", () => {
  const inner = tpl(["<strong>", "</strong>"], "Hi");
  const host = document.createElement("div");
  host.appendChild(fragmentFromTemplateLike(tpl(["<p>", "</p>"], inner)));
  assert.equal(host.querySelector("p > strong")?.textContent, "Hi");
});

test("plain values and node arrays keep their existing behavior", () => {
  const span = document.createElement("span");
  span.textContent = "node";
  const host = document.createElement("div");
  host.appendChild(parseFragment(tpl(["<p>", " ", " ", "</p>"], 42, [span, "text"], null)));
  assert.equal(host.querySelector("p").textContent.replace(/\s+/g, " ").trim(), "42 nodetext");
});
