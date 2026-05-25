# Colocar o CRM ARCO ADS no GitHub — passo a passo

Repositório deste projeto:

**https://github.com/joaofreitasads-code/crm---arco---ads**

---

## O que você está fazendo

1. Colocar **só o código** no GitHub (site).
2. **Não** enviar senhas (arquivo `.env`) nem banco local (`dev.db`).
3. Depois, no Railway, colar tokens no painel **Variables** (não no GitHub).

---

## PARTE A — Instalar Git no Mac (uma vez só)

1. Abra o **Terminal** (Spotlight → digite `Terminal` → Enter).
2. Cole e pressione Enter:

```bash
xcode-select --install
```

3. Se abrir uma janela da Apple pedindo instalação → clique **Instalar** e aguarde (pode levar 10–20 min).
4. Teste:

```bash
git --version
```

Se aparecer algo como `git version 2.x`, está ok.

**Link oficial Apple:** https://developer.apple.com/xcode/resources/

---

## PARTE B — Repositório no GitHub (site)

1. Abra o navegador e faça login: https://github.com/login  
2. Abra o repositório (já criado):  
   https://github.com/joaofreitasads-code/crm---arco---ads  
3. Se o repositório estiver **vazio**, você verá instruções na tela — use a **Parte C** abaixo (Terminal), não precisa criar de novo.

**Se ainda não tiver repositório:**

1. https://github.com/new  
2. **Repository name:** `crm---arco---ads`  
3. Marque **Private**  
4. **Não** marque "Add a README"  
5. **Create repository**

**Documentação GitHub (criar repositório):**  
https://docs.github.com/pt/get-started/quickstart/create-a-repo

---

## PARTE C — Enviar código do Mac (Terminal)

Copie **bloco por bloco**, na ordem. Espere cada comando terminar antes do próximo.

### C1 — Ir até a pasta do projeto

```bash
cd ~/Projects/crm-arco-ads
```

### C2 — Iniciar Git

```bash
git init
```

### C3 — Selecionar arquivos

```bash
git add .
```

### C4 — Conferir (IMPORTANTE)

```bash
git status
```

**NÃO pode aparecer na lista:**

- `.env`
- `dev.db`

**Deve aparecer:** `src/`, `prisma/`, `package.json`, etc.

Se `.env` aparecer → **pare** e não faça commit. O `.gitignore` do projeto já deveria bloquear; avise quem te ajuda.

### C5 — Primeiro commit

```bash
git commit -m "CRM ARCO ADS"
```

### C6 — Conectar ao GitHub

```bash
git remote add origin https://github.com/joaofreitasads-code/crm---arco---ads.git
```

Se der erro `remote origin already exists`:

```bash
git remote set-url origin https://github.com/joaofreitasads-code/crm---arco---ads.git
```

### C7 — Branch main

```bash
git branch -M main
```

### C8 — Enviar (push)

```bash
git push -u origin main
```

---

## PARTE D — Login quando o Terminal pedir

O GitHub **não aceita mais senha da conta** no Terminal. Use **token**.

### D1 — Criar token

1. https://github.com/settings/tokens  
2. **Generate new token** → **Generate new token (classic)**  
3. Note: `CRM Mac`  
4. Expiration: 90 days (ou No expiration se for só você)  
5. Marque a caixa **`repo`** (acesso a repositórios)  
6. **Generate token**  
7. **Copie o token** (começa com `ghp_...`) — só aparece uma vez

**Documentação token:**  
https://docs.github.com/pt/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token

### D2 — No Terminal, quando pedir

- **Username:** `joaofreitasads-code`  
- **Password:** cole o **token** (não a senha do GitHub)

---

## PARTE E — Conferir no site

1. Abra: https://github.com/joaofreitasads-code/crm---arco---ads  
2. Você deve ver pastas: `src`, `prisma`, `public`, arquivos `package.json`, `RAILWAY.md`, etc.  
3. **Não** deve existir arquivo `.env` no repositório.

---

## PARTE F — Alternativa sem Terminal (upload no navegador)

Se não quiser usar Git:

1. Finder → pasta `Projects` → `crm-arco-ads`  
2. Selecione **tudo** (`Cmd+A`)  
3. **Desmarque** (não envie): `.env`, `dev.db`, pastas `.next` e `node_modules`  
4. Abra: https://github.com/joaofreitasads-code/crm---arco---ads/upload  
5. Arraste os arquivos selecionados para a página  
6. Em baixo: mensagem `CRM ARCO ADS` → **Commit changes**

**Limite:** muitos arquivos podem ser lentos; Terminal é melhor.

**Ajuda upload:**  
https://docs.github.com/pt/repositories/working-with-files/managing-files/adding-a-file-to-a-repository

---

## PARTE G — Depois do GitHub (Railway)

1. https://railway.app  
2. **New Project** → **Deploy from GitHub repo**  
3. Escolha `crm---arco---ads`  
4. Volume `/data` + Variables (ver `RAILWAY.md`)

---

## Erros comuns

| Mensagem | O que fazer |
|----------|-------------|
| `git: command not found` | Rode `xcode-select --install` |
| `failed to push` / auth | Use token em vez de senha (Parte D) |
| `remote origin already exists` | `git remote set-url origin https://github.com/joaofreitasads-code/crm---arco---ads.git` |
| `.env` no `git status` | Não commite; peça ajuda para revisar `.gitignore` |

---

## Texto para colar em outra IA

Copie o bloco abaixo:

```
Preciso subir o projeto Next.js "crm-arco-ads" do Mac para o GitHub.

Repositório: https://github.com/joaofreitasads-code/crm---arco---ads.git
Pasta local: ~/Projects/crm-arco-ads

Regras:
- Não commitar .env nem dev.db
- Usuário GitHub: joaofreitasads-code
- Me guie comando por comando no Terminal (git init, add, commit, remote, push)
- Se auth falhar, explicar como criar Personal Access Token com escopo repo
- Depois explicar deploy no Railway com volume /data

Estou no macOS. Se git não existir, preciso de xcode-select --install primeiro.
```

---

## Links úteis (oficiais)

| Assunto | Link |
|---------|------|
| Criar repositório | https://docs.github.com/pt/get-started/quickstart/create-a-repo |
| Token de acesso | https://docs.github.com/pt/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token |
| Adicionar arquivos (upload) | https://docs.github.com/pt/repositories/working-with-files/managing-files/adding-a-file-to-a-repository |
| Push via HTTPS | https://docs.github.com/pt/get-started/using-git/pushing-commits-to-a-remote-repository |
| GitHub Desktop (interface gráfica, opcional) | https://desktop.github.com/ |

---

## GitHub Desktop (sem Terminal) — opcional

Se preferir **cliques em vez de comandos**:

1. Baixe: https://desktop.github.com/  
2. Instale e faça login com `joaofreitasads-code`  
3. **File → Add Local Repository** → escolha `~/Projects/crm-arco-ads`  
4. Confira que `.env` não está na lista de changes  
5. Summary: `CRM ARCO ADS` → **Commit to main**  
6. **Publish repository** ou **Push origin**

Tutorial Desktop:  
https://docs.github.com/pt/desktop/installing-and-authenticating-to-github-desktop
