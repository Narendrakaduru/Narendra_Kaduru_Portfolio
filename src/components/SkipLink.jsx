/**
 * In-page skip link. Focusing the target explicitly makes it reliable across
 * browsers and single-page navigations, where fragment navigation does not
 * always move focus to a tabindex="-1" landmark.
 */
const SkipLink = () => (
  <a
    href="#main-content"
    className="sr-only-focusable"
    onClick={() => {
      const main = document.getElementById("main-content");
      if (!main) return;
      main.focus();
      main.scrollIntoView();
    }}
  >
    Skip to main content
  </a>
);

export default SkipLink;
