/* Document list: builds the ruled table from documents.json. */
(function () {
  "use strict";
  var rows = document.getElementById("doc-rows");

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  fetch("documents.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (data) {
      var html = data.documents.map(function (d) {
        var reader = "reader.html?doc=" + encodeURIComponent(d.id);
        var cls = d.archived ? ' class="archived"' : "";
        return "<tr" + cls + ">" +
          '<th scope="row"><p class="doc-title"><a href="' + reader + '">' + esc(d.title) + "</a>" +
            (d.latest ? ' <span class="latest">Latest</span>' : "") + "</p>" +
            '<p class="doc-edition">' + esc(d.edition || "") + "</p>" +
            '<p class="doc-desc">' + esc(d.description || "") + "</p></th>" +
          '<td class="num meta-cell pages">' + esc(d.pages) + " pages</td>" +
          '<td class="num meta-cell size">' + esc(d.size) + "</td>" +
          '<td class="actions meta-cell"><a href="' + reader + '">Read</a>' +
            '<a href="' + esc(d.file) + '" download>Download PDF</a></td>' +
          "</tr>";
      }).join("");
      rows.innerHTML = html;
    })
    .catch(function (err) {
      rows.innerHTML = '<tr><td colspan="4">The document list could not be loaded (' +
        esc(err.message) + '). See the <a href="https://github.com/PrafullJ0shi/RupeeClarity/tree/main/docs">docs folder on GitHub</a>.</td></tr>';
    });
})();
