// Aplica o tema salvo antes de a página aparecer, evitando o "piscar" de cores.
// Arquivo separado (e não um script inline) para respeitar a política de segurança (CSP).
(function () {
  var tema = "claro";
  try {
    var preferencias = JSON.parse(localStorage.getItem("caminhos_preferencias") || "{}");
    tema = preferencias.tema || "claro";
  } catch {
    tema = "claro";
  }
  var escuro =
    tema === "escuro" ||
    (tema === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-tema", escuro ? "escuro" : "claro");
})();
