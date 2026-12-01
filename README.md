# Exemplos da Integracore

Sites e dashboards de exemplo por ramo, publicados em `https://exemplos.integracore.online`.
Todos abrem com o nome da empresa pelo link: `.../sites/barbearia/?nome=Barbearia%20do%20Zé`.

- `index.html`: lista de todos os exemplos, com um campo para digitar o nome da empresa.
- `sites/<ramo>/`: 15 sites (papelaria, hamburgueria, restaurante, acai, barbearia, salao, clinica, varejo, materiais, petshop, academia, oficina, imobiliaria, servicos, generico).
- `dashboards/<tipo>/`: vendas, agenda, atendimento, pedidos, estoque.
- `assets/`: estilos e scripts compartilhados.

## Publicar no GitHub Pages
1. Crie o repositório público `integracore-exemplos` e envie todo o conteúdo desta pasta (inclusive `CNAME` e `.nojekyll`).
2. **Settings > Pages**: *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. No Cloudflare, crie o registro `CNAME` `exemplos` apontando para `SEU-USUARIO.github.io`, com o proxy desligado (nuvem cinza).
4. Volte em **Settings > Pages**, confira o domínio `exemplos.integracore.online` e marque *Enforce HTTPS* quando o certificado sair.

Os arquivos são gerados por `fonte/build/exemplos.py` do pacote do robô. Para mudar textos ou preços, edite lá e gere de novo.
