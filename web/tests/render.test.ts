import { describe, expect, it } from "vitest";
import { cleanCss, cleanHtml } from "../lib/render";

// Claude writes section HTML and CSS. These tests pin down what the sanitiser must remove
// before that code reaches the preview or the exported site.

describe("cleanHtml", () => {
  it("removes script, iframe, object, embed, link, meta and base tags", () => {
    const out = cleanHtml(
      `<h1>Hi</h1><script>alert(1)</script><iframe src="x"></iframe><object data="x"></object><embed src="x"><link rel="stylesheet" href="x"><meta http-equiv="refresh" content="0"><base href="x">`,
    );
    expect(out).toBe("<h1>Hi</h1>");
  });

  it("cannot be tricked into rebuilding a script tag from nested pieces", () => {
    expect(cleanHtml(`<scr<script>ipt>alert(1)</script>`)).not.toMatch(/<\s*script/i);
    expect(cleanHtml(`<<script>script>alert(1)<</script>/script>`)).not.toMatch(/<\s*script/i);
  });

  it("removes inline event handlers", () => {
    expect(cleanHtml(`<img src="a.jpg" onerror="alert(1)" alt="a">`)).not.toMatch(/onerror/i);
    expect(cleanHtml(`<button onClick='go()'>Go</button>`)).not.toMatch(/onclick/i);
    expect(cleanHtml(`<img/src=x/onerror=alert(1)>`)).not.toMatch(/onerror/i);
  });

  it("neutralises javascript: links", () => {
    expect(cleanHtml(`<a href="javascript:alert(1)">x</a>`)).toBe(`<a href="#">x</a>`);
  });

  it("strips section tags so Claude cannot break out of its section wrapper", () => {
    expect(cleanHtml(`</section><section class="evil"><p>x</p>`)).toBe("<p>x</p>");
  });

  it("keeps ordinary markup", () => {
    const html = `<div class="hero"><h1>Cold brew</h1><p>Made in Coorg.</p><a href="/shop">Shop</a></div>`;
    expect(cleanHtml(html)).toBe(html);
  });
});

describe("cleanCss", () => {
  it("drops @import and remote or javascript urls", () => {
    const out = cleanCss(`@import url(https://x.com/a.css); .a{background:url(https://x.com/t.png)}`, "s-hero");
    expect(out).not.toMatch(/@import/);
    expect(out).not.toMatch(/https:/);
  });

  it("scopes global selectors to the section", () => {
    const out = cleanCss(`body{margin:0} :root{--a:1}`, "s-hero");
    expect(out).toContain(".s-hero{");
    expect(out).not.toMatch(/(^|})\s*(body|:root)\s*{/);
  });

  it("removes style tags", () => {
    expect(cleanCss(`<style>.a{color:red}</style>`, "s-x")).toBe(".a{color:red}");
  });
});
