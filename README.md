# Woodji

Loja de orçamentos para móveis de madeira por medida. O cliente envia fotos, esboços ou documentos e recebe uma folha de orçamento com preço, medidas, desenho técnico e prazo de entrega. Depois paga, envia o comprovativo e acompanha o pedido até à entrega.

## O que tem

- Página inicial com textura de madeira e uma história que avança com o scroll (do esboço à peça entregue)
- Pedido de orçamento com envio de imagens e PDF
- Página de cada pedido com o estado em 7 etapas, a folha de orçamento e o pagamento por comprovativo
- Ficha de cliente
- Trabalhos entregues (galeria pública gerida pela equipa)
- Gestão: painel de vendas e pedidos, editor da folha de orçamento com desenho técnico gerado a partir das medidas, clientes, trabalhos, guia da marca e definições (IBAN, IVA, materiais e preços por m²)

## Onde está

- **Loja**: https://vitormsgoncalves.github.io/woodji/ , ligada ao Supabase (tabelas `wj_`, ficheiros `wj-pedidos` e `wj-trabalhos`, entrada com Google ou link por email).
- **Demonstração**: https://vitormsgoncalves.github.io/woodji/demo/ , com dados fictícios que ficam só no navegador.
- Os administradores (tabela `wj_admins`) recebem emails de pedidos novos e mudanças de estado pela função `wj-notify` (Resend).

## Correr no computador

```bash
npm install
VITE_DEMO=1 npm run dev
```

Feito com React, Vite e o sistema de design Astryx.
