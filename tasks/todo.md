# Harbour homepage: see plan/site-redesign-candidates-plan.md

- [x] Branch off Master (`feat/harbour-home`), baseline tests and build green
- [x] Shared head component, so the harbour page and the blog keep the same SEO tags
- [x] Content: panels as real HTML from work.json, career.ts, profile.ts and the blog posts
- [x] Scene: port the prototype into src/scripts/harbour, loaded after the page is usable
- [x] Old links (#experience, #projects, #stack, #contact) still land in the right place
- [x] Contact form restyled and still validating
- [x] Blog and 404 restyled to match, with the bookshop above the list
- [x] Remove the parts of the old homepage nothing uses any more
- [x] Verify: tests, build, links, sizes, scrolled panels, no GPU, blocked script, plain page
- [ ] PR, review comments, merge, live site checked

## Review

- 46 unit tests. The old career-trace and homepage tests went with the code they covered.
- In a real browser: 27 behaviour checks, 4 contact form checks (network faked, nothing sent), 3 fallback checks.
- Menu buttons stay clickable over every scrolled panel: 50 checks at each of 6 window sizes, no failures.
- Links in `dist`: the only miss is the 404 page's own address, as before.
- 61 drawing instructions a frame, the same as the prototype. It was 133 until the merge step was fixed.
- Sizes, compressed: page 4 KB, scene with Three.js 141 KB, one picture 63 to 112 KB.
- Not checked on a real phone.
