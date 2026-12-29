// Plugin di Babel (lo usa vite.config.js): i testi con un colore del tema diventano
// tinta("…"). Vedi src/lib/tema.js. Con il lime tinta() restituisce lo stesso testo.
import { haColoriDelTema } from "../src/lib/tema.js";

export default function coloriDelTema({ types: t }) {
  const NOME = "__tinta";
  const chiama = testo => t.callExpression(t.identifier(NOME), [t.stringLiteral(testo)]);
  return {
    name: "colori-del-tema",
    visitor: {
      Program: {
        exit(path, stato) {
          if (!stato.usata) return;
          path.unshiftContainer("body", t.importDeclaration([t.importSpecifier(t.identifier(NOME), t.identifier("tinta"))], t.stringLiteral("/src/lib/tema.js")));
        },
      },
      StringLiteral(path, stato) {
        if (salta(stato) || !haColoriDelTema(path.node.value)) return;
        const p = path.parentPath;
        if (p.isImportDeclaration() || p.isExportDeclaration() || (p.isObjectProperty() && path.key === "key")) return;
        if (p.isCallExpression() && p.node.callee.name === NOME) return;
        stato.usata = true;
        path.replaceWith(p.isJSXAttribute() ? t.jsxExpressionContainer(chiama(path.node.value)) : chiama(path.node.value));
        path.skip();
      },
      TemplateLiteral(path, stato) {
        if (salta(stato) || path.parentPath.isTaggedTemplateExpression()) return;
        const { quasis, expressions } = path.node;
        if (!quasis.some(q => haColoriDelTema(q.value.cooked || ""))) return;
        stato.usata = true;
        const vuoto = fine => t.templateElement({ raw: "", cooked: "" }, fine);
        const q = [], e = [];
        quasis.forEach((pezzo, i) => {
          if (haColoriDelTema(pezzo.value.cooked || "")) { q.push(vuoto(false)); e.push(chiama(pezzo.value.cooked)); q.push(vuoto(false)); }
          else q.push(t.templateElement(pezzo.value, false));
          if (i < expressions.length) e.push(expressions[i]);
        });
        q.at(-1).tail = true;
        path.replaceWith(t.templateLiteral(q, e));
      },
    },
  };
}
const salta = stato => /node_modules|\/lib\/tema\.js$|\.test\.jsx?$/.test(stato.filename || "");
