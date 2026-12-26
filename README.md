# Maison Jake Souza

## Abrir neste computador

Acesse [a Maison](http://127.0.0.1:4173) ou o [painel da Jake](http://127.0.0.1:4173/#admin). Se o servidor estiver desligado, execute `npm start` em `D:\Portifolio\jacknails`. Deixe a janela aberta enquanto usa o site. O endereço é local. Um link público exige hospedagem com Node e armazenamento persistente.

A senha administrativa inicial fica em `private/admin.txt`. Ela foi gerada neste computador. Mantenha esse arquivo privado. Para trocar a senha, defina ADMIN_PASSWORD em .env e reinicie o servidor.

## Preparar a agenda

1. Em **Serviços**, revise os nomes, fotos, preços, duração e adicionais de demonstração. O botão de ativação controla o que fica visível. Em nomes e descrições, separe as traduções com uma barra vertical na ordem FR | PT | EN | ES. Uma única versão aparece nos quatro idiomas.
2. Em **Horários**, confira os dias, intervalos e a equipe. O formato 09:00-12:00,13:00-18:00 deixa uma hora de almoço. Um dia vazio fica fechado. A agenda usa o horário de Paris, oferece horários a cada 15 minutos e aceita marcações até 180 dias à frente. Cadastre férias e feriados em Bloqueios.
3. Em **Configurações**, verifique o programa de fidelidade, condições de cancelamento e cupons. Os valores iniciais são exemplos. Salve as alterações antes de sair da janela.
4. Teste uma reserva no celular. A demonstração registra simulações no computador, separadas dos horários reais. Use dados fictícios. Para receber clientes, desative a demonstração só depois de validar a agenda e configurar a hospedagem e o envio de e-mails.
5. O pagamento inicial é integralmente presencial. A Jake registra o recebimento pela Agenda. O relatório por período usa a data do atendimento e os recebimentos registrados. A opção PDF abre a impressão do navegador. Escolha salvar em PDF.
6. A lista de espera guarda os contatos. A Jake chama a próxima pessoa manualmente. Os links do WhatsApp preparam a conversa com o número +33 6 11 93 00 53. O envio é feito pela cliente.

## Recursos e limites

- O provador usa uma mão 3D criada em código. A imagem de abertura é uma criação editorial e o portfólio mostra trabalhos reais. O modelo e as cores são ilustrativos. Em dispositivos sem WebGL há uma prévia 2D básica.
- O perfil da cliente é opcional. Para uma reserva sem conta, guarde o link privado da confirmação. O navegador também guarda uma cópia nesse aparelho. Evite computadores compartilhados.
- O painel tem um manifesto para abrir em modo independente em navegadores compatíveis. Para uso no celular fora deste computador é necessário um endereço público HTTPS. O funcionamento depende de conexão.
- Não há integrações externas ativas por padrão. O e-mail precisa de SMTP. Google Agenda precisa de autorização da Jake e usa uma agenda compartilhada. A disponibilidade leva em conta os eventos ocupados e o sistema envia as criações, alterações e cancelamentos feitos no site. Gerencie as reservas pelo site. Alterar o evento diretamente no Google não reescreve os dados da cliente.
- O recurso opcional de adiantamentos via Stripe permanece desligado. Antes de ativá-lo, valide o checkout, a conciliação, as falhas de conexão e os reembolsos em ambiente de teste. Reembolsos são manuais.
- Antes de publicar, revise as informações do estabelecimento, os dados pessoais coletados, a política de privacidade, a retenção de dados, as condições de uso e o acesso administrativo. O cadastro local ainda não oferece recuperação de senha por e-mail ou verificação de endereço.

## Ambiente

Projeto testado com Node 26.13. Uma instalação limpa usa `npm ci`, `npm run build` e `npm start`. Após alterar a interface rode `npm run build`. Os testes são executados com `npm test` e usam dados isolados e sem integrações externas.

O servidor deve rodar em um único processo Node. Não publique a pasta do projeto como arquivos estáticos. O servidor entrega somente a pasta dist e as fotos públicas cadastradas. Mantenha private fora da raiz pública e faça backups consistentes do SQLite e dos uploads. Para produção, use um proxy HTTPS preservando o Host e defina PUBLIC_URL, uma senha forte e DATA_DIR em disco persistente. O arquivo .env.example lista as variáveis opcionais. Não inclua senhas ou arquivos de clientes no repositório.

O código da interface está em src. A agenda, a autenticação e os dados ficam em server.js. As conexões externas estão em sync.js. A pasta images guarda os materiais originais e public/images contém as versões servidas. O arquivo CAPA.md documenta a criação da imagem editorial.

## Vercel e Supabase

A integração utiliza POSTGRES_URL, configurada pela integração da Vercel, e valida o certificado público supabase-ca.crt. A tabela em maison_private não é exposta pela API pública do Supabase. Cada alteração passa por uma transação que impede reservas simultâneas para o mesmo horário. Em produção o acesso administrativo fica desabilitado até definir ADMIN_PASSWORD como variável sigilosa na Vercel, com pelo menos oito caracteres, e publicar novamente. Não reutilize nem envie a senha pelo chat.

A prévia e a produção compartilham este banco. Deixe o modo de demonstração ativado até validar os serviços, preços, horários e acesso ao painel. Uma reserva de teste foi criada e cancelada no modo de demonstração. Os lembretes agendados por processo não funcionam na Vercel e necessitam de um agendador externo. Cobranças antecipadas por Stripe ficam desabilitadas na Vercel até implementar e testar notificações de pagamento confiáveis. As integrações externas e backups precisam ser configurados antes de operar com clientes reais.
