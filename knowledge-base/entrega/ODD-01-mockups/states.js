// Cambia de estado con el hash de la URL: cada [data-show="a b"] se ve en esos estados.
function applyState() {
  const links = [...document.querySelectorAll(".states a")];
  const current = location.hash.slice(1) || links[0].hash.slice(1);
  for (const link of links) link.setAttribute("aria-current", String(link.hash === "#" + current));
  for (const node of document.querySelectorAll("[data-show]")) node.hidden = !node.dataset.show.split(" ").includes(current);
  document.body.dataset.state = current;
}
addEventListener("hashchange", applyState);
for (const button of document.querySelectorAll("[data-go]")) button.addEventListener("click", () => { location.hash = button.dataset.go; });
applyState();
