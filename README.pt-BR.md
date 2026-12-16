# Framebudget

**Calcule o custo de produzir um vídeo com IA antes de gastar créditos.** Planeje as cenas, estime quantas tentativas serão necessárias e descubra se o seu saldo cobre o projeto.

[English](README.md) · [Baixar o projeto](https://github.com/antonylopesdrummer-wq/framebudget/archive/refs/heads/main.zip) · [Plano de exemplo](example.json) · [Licença MIT](LICENSE)

## Como começar

1. Baixe o ZIP, extraia a pasta e abra `index.html` em um navegador moderno. Mantenha os arquivos na mesma pasta. Se a página abrir em inglês, clique em **PT**.
2. Informe o saldo atual de créditos, a quantidade de créditos em um pacote e o preço do pacote em dólares. Os preços iniciais são fictícios.
3. Cadastre uma linha por cena. Em **Créd. / geração**, coloque a quantidade de créditos que o seu provedor cobra por uma geração completa com a duração, o modelo e a qualidade escolhidos. Se alterar a duração, confira o preço novamente. Os segundos servem para somar o tempo de material final.
4. Em **Versões**, informe quantas variações quer aproveitar. Em **Tentativas**, conte quantas gerações pretende fazer para chegar a cada versão, incluindo a primeira.
5. Use **Salvar JSON** para continuar depois e **Abrir JSON** para retomar o plano. **Exportar CSV** gera uma planilha com os custos por cena. Salve antes de fechar a aba.

A calculadora funciona offline. Os dados ficam na memória da aba e nos arquivos que você salvar. Ela não se conecta ao seu provedor nem consome créditos. Se usar saldos de plataformas diferentes, faça um plano para cada uma.

## Exemplo de campanha

| Cena | Segundos | Versões | Tentativas por versão | Créditos por geração | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Abertura | 5 | 2 | 3 | 40 | 240 |
| Detalhe do produto | 10 | 3 | 2 | 80 | 480 |
| Encerramento | 5 | 1 | 2 | 40 | 80 |
| **Total** | | | | | **800** |

As 14 gerações rendem 45 segundos de material selecionado, somando as seis versões. Com saldo de 1.000 créditos e pacote de 1.200 créditos por US$ 60, o consumo equivale a **US$ 40**. Sobram **200 créditos**, sem recarga.

Se cada versão exigir mais uma tentativa, o consumo sobe para 1.160 créditos, equivalentes a **US$ 58**. Faltam 160 créditos. Se a plataforma vender apenas pacotes inteiros pelo preço informado, será preciso desembolsar **US$ 60** para comprar um.

O cálculo usa o mesmo preço por crédito para o saldo atual e para a recarga. Não inclui impostos, descontos, tentativas gratuitas, regras de assinatura ou custos de edição. O motor arredonda cada cena e o total de forma independente até o centavo mais próximo. A soma das linhas arredondadas pode diferir do total.

## Terminal e automações

Na pasta extraída, com Node.js 20 ou superior, execute os comandos abaixo. O projeto não exige instalação de pacotes.

```sh
node cli.js example.json
node cli.js --csv example.json > orcamento.csv
node cli.js --json - < example.json
node standalone.js > Framebudget.html
node --test
```

O comando opcional `standalone.js` reúne o aplicativo e a licença em um único arquivo HTML portátil.

O JSON salvo no navegador pode ser usado como entrada no terminal. O JSON de saída do terminal contém o relatório calculado. O CSV tem cabeçalhos em inglês, vírgula como separador e ponto decimal. Nomes de cenas que podem virar fórmulas recebem um apóstrofo de proteção.

Consulte [os campos, limites e exemplos em JavaScript](README.md#use-the-shared-engine).

## Como contribuir

Ao relatar um problema, use um plano pequeno com dados fictícios e mostre o resultado esperado e o obtido. Para propor mudanças, adicione um teste e execute `node --test`. Confira a interface nos dois idiomas, em uma tela estreita e ao salvar e reabrir um plano. Mantenha o navegador e o terminal usando a mesma lógica de cálculo.

Distribuído sob a [licença MIT](LICENSE).
