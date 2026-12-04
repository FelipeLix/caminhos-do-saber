"""Teste de ponta a ponta da interface (opcional).

Requisitos: Python 3.10+ e Playwright (pip install playwright && playwright install chromium).
Com a API (npm run api) e o frontend (npm run dev) rodando e o banco recém-criado (npm run banco):

    python tests/e2e.py                # usa http://localhost:5173
    python tests/e2e.py http://localhost:5173

O teste cadastra e exclui um doador e registra uma doação. Rode "npm run banco" depois
para voltar aos dados de demonstração. Para usar o Chrome instalado: CHROME_PATH=/caminho/do/chrome
"""
import csv, io, os, re, sys
from playwright.sync_api import sync_playwright, expect

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
ok = 0
def passo(nome):
    global ok; ok += 1; print(f"  ✓ {nome}")

def entrar(pg):
    pg.click("#preencher-demo"); pg.click("#entrar")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--lang=pt-BR"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900}, locale="pt-BR", accept_downloads=True)
    pg = ctx.new_page()
    erros = []
    pg.on("console", lambda m: erros.append(m.text) if m.type == "error" and "401" not in m.text and "409" not in m.text and "Failed to load resource" not in m.text else None)
    pg.on("pageerror", lambda e: erros.append(str(e)))

    # 1. Rota protegida sem login -> login -> volta ao destino
    pg.goto(f"{URL}/#/doacoes")
    expect(pg.locator("#form-login")).to_be_visible()
    passo("rota protegida redireciona para o login")
    pg.fill("#login-email", "voluntario@caminhosdosaber.org"); pg.fill("#login-senha", "errada"); pg.click("#entrar")
    expect(pg.locator("#msg-login")).to_contain_text("inválid")
    passo("senha incorreta mostra erro")
    pg.click("#mostrar-senha"); assert pg.get_attribute("#login-senha", "type") == "text"; pg.click("#mostrar-senha")
    passo("mostrar/ocultar senha")
    entrar(pg)
    pg.wait_for_url("**/#/doacoes")
    expect(pg.get_by_role("heading", name="Doações", exact=True)).to_be_visible()
    passo("após login volta à página pedida")

    # 2. Painel com dados reais
    pg.goto(f"{URL}/#/painel")
    expect(pg.locator(".grade-indicadores")).to_contain_text("6")
    expect(pg.locator(".grade-indicadores")).to_contain_text("355")
    passo("painel mostra 6 doadores e 355 materiais")

    # 3. Doadores: criar, validar, duplicado, editar, buscar, excluir
    pg.goto(f"{URL}/#/doadores")
    pg.get_by_role("button", name="Novo doador").click()
    form = pg.locator("#form-doador")
    pg.get_by_role("button", name="Cadastrar doador").click()
    expect(form.locator(".erro-campo:visible").first).to_contain_text("nome")
    passo("formulário de doador valida campos")
    form.locator("[name=nome]").fill("Doador E2E Teste")
    form.locator("[name=email]").fill("mariana.alves@exemplo.com")
    pg.get_by_role("button", name="Cadastrar doador").click()
    expect(form.locator(".erro-campo:visible")).to_contain_text("já cadastrado")
    expect(form).to_be_visible()
    passo("e-mail duplicado é recusado (409) sem fechar o formulário")
    form.locator("[name=email]").fill("e2e@exemplo.com")
    pg.get_by_role("button", name="Cadastrar doador").click()
    expect(form).to_be_hidden()
    expect(pg.locator(".toasts")).to_contain_text("Doador E2E Teste")
    passo("doador cadastrado")
    pg.get_by_label("Buscar doadores").fill("E2E")
    linhas = pg.locator("tbody tr")
    expect(linhas).to_have_count(1)
    passo("busca de doadores")
    pg.get_by_role("button", name="Ações para Doador E2E Teste").click()
    pg.get_by_role("menuitem", name="Editar").click()
    pg.locator("#form-doador [name=telefone]").fill("(11) 90000-0000")
    pg.get_by_role("button", name="Salvar alterações").click()
    expect(pg.locator("tbody")).to_contain_text("(11) 90000-0000")
    passo("doador editado")
    pg.get_by_role("button", name="Ações para Doador E2E Teste").click()
    pg.get_by_role("menuitem", name="Excluir").click()
    pg.get_by_role("button", name="Excluir doador").click()
    expect(pg.locator(".vazio")).to_be_visible()
    passo("doador sem doações excluído")
    pg.get_by_label("Buscar doadores").fill("Mariana")
    pg.get_by_role("button", name="Ações para Mariana Alves").click()
    pg.get_by_role("menuitem", name="Excluir").click()
    expect(pg.locator("dialog[open]")).to_contain_text("doaç")
    pg.get_by_role("button", name="Entendi").click()
    expect(pg.locator("tbody tr")).to_have_count(1)
    passo("doador com doações não é excluído (aviso)")
    pg.get_by_role("button", name="Ações para Mariana Alves").click()
    pg.get_by_role("menuitem", name="Ver detalhes").click()
    expect(pg.locator("dialog[open]")).to_contain_text("Caderno")
    pg.keyboard.press("Escape")
    passo("detalhes do doador com histórico")

    # 4. Registrar doação
    pg.goto(f"{URL}/#/doacoes/nova")
    pg.get_by_role("button", name="Registrar doação").click()
    expect(pg.locator(".formulario-doacao")).to_contain_text("doador")
    passo("registro valida campos obrigatórios")
    pg.locator("[name=id_doador]").select_option(label="Juliana Pereira")
    pg.get_by_label("Material 1", exact=True).select_option(index=1)
    pg.get_by_label("Quantidade do material 1").fill("7")
    pg.get_by_role("button", name="Adicionar material").click()
    escolhido = pg.get_by_label("Material 1", exact=True).input_value()
    assert pg.get_by_label("Material 2", exact=True).locator(f"option[value='{escolhido}']").is_disabled()
    passo("material já escolhido fica indisponível na outra linha")
    pg.get_by_label("Material 2", exact=True).select_option(index=3)
    pg.get_by_label("Quantidade do material 2").fill("3")
    expect(pg.locator("aside.resumo-doacao")).to_contain_text("10")
    passo("resumo ao vivo soma 10 materiais")
    pg.get_by_role("button", name="Registrar doação").click()
    dlg = pg.locator("dialog[open]")
    expect(dlg).to_contain_text("10 materiais")
    passo("confirmação de sucesso")
    dlg.get_by_role("link", name="Ver doação").click()
    expect(pg.locator("dialog[open]")).to_contain_text("Juliana Pereira")
    passo("abre os detalhes da doação registrada")
    pg.keyboard.press("Escape")

    # 5. Doações: busca, filtros, visualização, CSV
    pg.goto(f"{URL}/#/doacoes")
    expect(pg.locator(".resumo-selecao")).to_contain_text("6")
    pg.get_by_label("Buscar doações").fill("Horizonte")
    expect(pg.locator("tbody tr")).to_have_count(1)
    passo("busca de doações")
    pg.get_by_label("Buscar doações").fill("")
    pg.get_by_label("Categoria").select_option(label="Tecnologia")
    expect(pg.locator("tbody tr")).to_have_count(1)
    passo("filtro por categoria")
    pg.get_by_role("button", name="Limpar filtros").first.click()
    pg.get_by_label("Período").select_option(value="personalizado")
    pg.get_by_label("De", exact=True).fill("2026-10-01"); pg.get_by_label("Até", exact=True).fill("2026-10-31")
    expect(pg.locator("tbody tr")).to_have_count(2)
    passo("filtro por período personalizado")
    pg.get_by_role("button", name="Limpar filtros").first.click()
    with pg.expect_download() as dl:
        pg.get_by_role("button", name="Exportar CSV").click()
    conteudo = open(dl.value.path(), encoding="utf-8-sig").read()
    linhas_csv = list(csv.reader(io.StringIO(conteudo), delimiter=";"))
    assert len(linhas_csv) >= 7, linhas_csv[:3]
    passo(f"CSV exportado ({len(linhas_csv)-1} linhas, uma por material)")
    pg.get_by_role("radio", name="Cartões").click()
    pg.reload(); pg.wait_for_timeout(800)
    expect(pg.get_by_role("radio", name="Cartões")).to_have_attribute("aria-checked", "true")
    passo("visualização em cartões persiste após recarregar")
    pg.get_by_role("radio", name="Lista").click()

    # 6. Preferências: tema e menu recolhido
    pg.goto(f"{URL}/#/configuracoes")
    pg.get_by_role("tab", name="Preferências").click()
    pg.get_by_text("Escuro", exact=True).click()
    pg.reload(); pg.wait_for_timeout(500)
    assert pg.evaluate("document.documentElement.dataset.tema") == "escuro"
    passo("tema escuro persiste")
    pg.get_by_role("tab", name="Preferências").click()
    pg.get_by_text("Claro", exact=True).click()
    pg.get_by_role("button", name="Recolher menu").click()
    pg.reload(); pg.wait_for_timeout(500)
    assert pg.locator(".app.recolhido").count() == 1
    pg.get_by_role("button", name="Expandir menu").click()
    passo("menu recolhido persiste")

    # 7. Sessão expirada
    pg.evaluate("""()=>{const t=localStorage.getItem('caminhos_token').split('.');const c=JSON.parse(atob(t[1].replace(/-/g,'+').replace(/_/g,'/')));c.exp=Math.floor(Date.now()/1000)-60;t[1]=btoa(JSON.stringify(c)).replace(/=+$/,'').replace(/\\+/g,'-').replace(/\\//g,'_');localStorage.setItem('caminhos_token',t.join('.'))}""")
    pg.reload()
    expect(pg.locator("#msg-login")).to_contain_text("expirou")
    assert pg.evaluate("localStorage.getItem('caminhos_token')") is None
    passo("sessão expirada volta ao login com aviso")

    # 8. Sair e páginas públicas
    entrar(pg)
    expect(pg).to_have_url(re.compile(r"#/configuracoes"))
    pg.get_by_role("button", name="Sair do sistema").click()
    expect(pg.locator("#form-login")).to_be_visible()
    assert pg.evaluate("localStorage.getItem('caminhos_token')") is None
    passo("sair apaga o token")
    for rota, titulo in [("termos", "Termos de uso"), ("privacidade", "Política de privacidade"), ("cookies", "Cookies e armazenamento"), ("sobre", "Educação"), ("ajuda", "Central de ajuda")]:
        pg.goto(f"{URL}/#/{rota}")
        expect(pg.locator("main h1")).to_contain_text(titulo)
    passo("termos, privacidade, cookies, sobre e ajuda abrem sem login")

    # 9. Mobile: menu lateral
    m = ctx.new_page(); m.set_viewport_size({"width": 390, "height": 800})
    m.goto(f"{URL}/#/login"); entrar(m); m.wait_for_url("**/#/painel")
    m.get_by_role("button", name="Abrir menu").click()
    m.locator(".menu-lateral").get_by_role("link", name="Doadores", exact=True).click()
    m.wait_for_url("**/#/doadores")
    expect(m.locator(".menu-lateral")).not_to_be_in_viewport()
    passo("menu móvel navega e fecha")

    assert not erros, erros
    passo("nenhum erro no console")
    b.close()
print(f"\nE2E: {ok} verificações passaram.")
