-- Gerado por tools/importador/importar.mjs — não edite à mão (rode o importador de novo).
-- Migração REPETÍVEL do Flyway: reexecuta sozinha se o arquivo mudar; por isso usa "upsert".
INSERT INTO categories (slug, name) VALUES
  ('realismo', 'Realismo'),
  ('romantismo', 'Romantismo'),
  ('naturalismo', 'Naturalismo'),
  ('arcadismo', 'Arcadismo'),
  ('colonial', 'Período Colonial')
AS novo ON DUPLICATE KEY UPDATE name = novo.name;

INSERT INTO authors (slug, name, birth_year, death_year, birthplace, bio, wikipedia_url) VALUES
  ('machado-de-assis', 'Machado de Assis', 1839, 1908, 'Rio de Janeiro (RJ)', 'Escritor carioca, fundador e primeiro presidente da Academia Brasileira de Letras. Autor de romances como Memórias Póstumas de Brás Cubas, Quincas Borba, Dom Casmurro, Esaú e Jacó, Memorial de Ayres, além de contos e crônicas. É considerado o maior nome da literatura brasileira.', 'https://pt.wikipedia.org/wiki/Machado_de_Assis'),
  ('jose-de-alencar', 'José de Alencar', 1829, 1877, 'Messejana, Fortaleza (CE)', 'Romancista e político cearense. Escreveu romances indianistas, como Iracema e O Guarani, além de romances urbanos e regionais (Senhora, Lucíola, Diva, O Gaúcho, etc.), e teve papel central na formação do romance romântico brasileiro.', 'https://pt.wikipedia.org/wiki/Jos%C3%A9_de_Alencar'),
  ('aluisio-azevedo', 'Aluísio Azevedo', 1857, 1913, 'São Luís (MA)', 'Romancista maranhense, principal nome do Naturalismo brasileiro. Escreveu O Mulato, O Cortiço, Casa de Pensão. Foi também jornalista e atuou na carreira diplomática.', 'https://pt.wikipedia.org/wiki/Alu%C3%ADsio_Azevedo'),
  ('jose-de-anchieta', 'José de Anchieta', 1534, 1597, 'São Cristóvão de La Laguna, Ilhas Canárias (Espanha)', 'Missionário jesuíta espanhol, considerado o ''Apóstolo do Brasil''. Escreveu poesia, teatro e cartas em português, tupi e latim. Fundou São Paulo e foi fundamental na catequese e colonização. Principal nome do período colonial brasileiro.', 'https://pt.wikipedia.org/wiki/Jos%C3%A9_de_Anchieta'),
  ('tomas-antonio-gonzaga', 'Tomás Antônio Gonzaga', 1744, 1810, 'Porto (Portugal)', 'Poeta luso-brasileiro, principal nome do Arcadismo no Brasil. Escreveu ''Marília de Dirceu'' sob pseudônimo Dirceu. Participou da Inconfidência Mineira, foi preso e deportado para Moçambique, onde morreu.', 'https://pt.wikipedia.org/wiki/Tom%C3%A1s_Ant%C3%B4nio_Gonzaga'),
  ('basilio-da-gama', 'Basílio da Gama', 1740, 1795, 'São José do Rio das Mortes, MG (então Capitania de Minas Gerais)', 'Poeta mineiro, principal nome do Arcadismo brasileiro ao lado de Gonzaga. Escreveu o poema épico ''O Uraguai'' (1769), que narra a Guerra Guaranítica. Foi jesuíta, expulso com a ordem, viveu na Itália e voltou ao Brasil.', 'https://pt.wikipedia.org/wiki/Bas%C3%ADlio_da_Gama')
AS novo ON DUPLICATE KEY UPDATE name = novo.name, birth_year = novo.birth_year, death_year = novo.death_year,
  birthplace = novo.birthplace, bio = novo.bio, wikipedia_url = novo.wikipedia_url;
