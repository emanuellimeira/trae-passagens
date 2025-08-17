// Serviço para buscar cidades brasileiras
const CITIES_API_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios';

// Cache para armazenar as cidades e evitar múltiplas requisições
let citiesCache = null;
let loadingPromise = null;

// Lista de principais cidades brasileiras para fallback
const MAJOR_CITIES = [
  { nome: 'São Paulo', uf: 'SP', codigo_ibge: '3550308' },
  { nome: 'Rio de Janeiro', uf: 'RJ', codigo_ibge: '3304557' },
  { nome: 'Brasília', uf: 'DF', codigo_ibge: '5300108' },
  { nome: 'Salvador', uf: 'BA', codigo_ibge: '2927408' },
  { nome: 'Fortaleza', uf: 'CE', codigo_ibge: '2304400' },
  { nome: 'Belo Horizonte', uf: 'MG', codigo_ibge: '3106200' },
  { nome: 'Manaus', uf: 'AM', codigo_ibge: '1302603' },
  { nome: 'Curitiba', uf: 'PR', codigo_ibge: '4106902' },
  { nome: 'Recife', uf: 'PE', codigo_ibge: '2611606' },
  { nome: 'Porto Alegre', uf: 'RS', codigo_ibge: '4314902' },
  { nome: 'Goiânia', uf: 'GO', codigo_ibge: '5208707' },
  { nome: 'Belém', uf: 'PA', codigo_ibge: '1501402' },
  { nome: 'Guarulhos', uf: 'SP', codigo_ibge: '3518800' },
  { nome: 'Campinas', uf: 'SP', codigo_ibge: '3509502' },
  { nome: 'São Luís', uf: 'MA', codigo_ibge: '2111300' },
  { nome: 'São Gonçalo', uf: 'RJ', codigo_ibge: '3304904' },
  { nome: 'Maceió', uf: 'AL', codigo_ibge: '2704302' },
  { nome: 'Duque de Caxias', uf: 'RJ', codigo_ibge: '3301702' },
  { nome: 'Natal', uf: 'RN', codigo_ibge: '2408102' },
  { nome: 'Teresina', uf: 'PI', codigo_ibge: '2211001' },
  { nome: 'Campo Grande', uf: 'MS', codigo_ibge: '5002704' },
  { nome: 'Nova Iguaçu', uf: 'RJ', codigo_ibge: '3303500' },
  { nome: 'São Bernardo do Campo', uf: 'SP', codigo_ibge: '3548708' },
  { nome: 'João Pessoa', uf: 'PB', codigo_ibge: '2507507' },
  { nome: 'Santo André', uf: 'SP', codigo_ibge: '3547809' },
  { nome: 'Osasco', uf: 'SP', codigo_ibge: '3534401' },
  { nome: 'Jaboatão dos Guararapes', uf: 'PE', codigo_ibge: '2607901' },
  { nome: 'São José dos Campos', uf: 'SP', codigo_ibge: '3549904' },
  { nome: 'Ribeirão Preto', uf: 'SP', codigo_ibge: '3543402' },
  { nome: 'Uberlândia', uf: 'MG', codigo_ibge: '3170206' },
  { nome: 'Contagem', uf: 'MG', codigo_ibge: '3118601' },
  { nome: 'Sorocaba', uf: 'SP', codigo_ibge: '3552205' },
  { nome: 'Aracaju', uf: 'SE', codigo_ibge: '2800308' },
  { nome: 'Feira de Santana', uf: 'BA', codigo_ibge: '2910800' },
  { nome: 'Cuiabá', uf: 'MT', codigo_ibge: '5103403' },
  { nome: 'Joinville', uf: 'SC', codigo_ibge: '4209102' },
  { nome: 'Juiz de Fora', uf: 'MG', codigo_ibge: '3136702' },
  { nome: 'Londrina', uf: 'PR', codigo_ibge: '4113700' },
  { nome: 'Aparecida de Goiânia', uf: 'GO', codigo_ibge: '5201108' },
  { nome: 'Niterói', uf: 'RJ', codigo_ibge: '3303302' },
  { nome: 'Ananindeua', uf: 'PA', codigo_ibge: '1500800' },
  { nome: 'Porto Velho', uf: 'RO', codigo_ibge: '1100205' },
  { nome: 'Caxias do Sul', uf: 'RS', codigo_ibge: '4305108' },
  { nome: 'Campos dos Goytacazes', uf: 'RJ', codigo_ibge: '3301009' },
  { nome: 'Florianópolis', uf: 'SC', codigo_ibge: '4205407' },
  { nome: 'Vila Velha', uf: 'ES', codigo_ibge: '3205309' },
  { nome: 'Macapá', uf: 'AP', codigo_ibge: '1600303' },
  { nome: 'Serra', uf: 'ES', codigo_ibge: '3205002' },
  { nome: 'Diadema', uf: 'SP', codigo_ibge: '3513801' },
  { nome: 'Betim', uf: 'MG', codigo_ibge: '3106705' },
  { nome: 'Jundiaí', uf: 'SP', codigo_ibge: '3525904' }
];

/**
 * Carrega todas as cidades brasileiras da API do IBGE
 */
const loadCities = async () => {
  if (citiesCache) {
    return citiesCache;
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = fetch(CITIES_API_URL)
    .then(response => {
      if (!response.ok) {
        throw new Error('Erro ao carregar cidades');
      }
      return response.json();
    })
    .then(cities => {
      // Formatar dados das cidades
      citiesCache = cities.map(city => ({
        nome: city.nome,
        uf: city.microrregiao.mesorregiao.UF.sigla,
        codigo_ibge: city.id.toString(),
        display: `${city.nome} - ${city.microrregiao.mesorregiao.UF.sigla}`
      }));
      return citiesCache;
    })
    .catch(error => {
      console.warn('Erro ao carregar cidades da API IBGE, usando lista de cidades principais:', error);
      // Em caso de erro, usar lista de cidades principais
      citiesCache = MAJOR_CITIES.map(city => ({
        ...city,
        display: `${city.nome} - ${city.uf}`
      }));
      return citiesCache;
    })
    .finally(() => {
      loadingPromise = null;
    });

  return loadingPromise;
};

/**
 * Busca cidades que correspondem ao termo de pesquisa
 * @param {string} searchTerm - Termo de pesquisa
 * @param {number} limit - Limite de resultados (padrão: 10)
 * @returns {Promise<Array>} Lista de cidades filtradas
 */
export const searchCities = async (searchTerm, limit = 10) => {
  if (!searchTerm || searchTerm.length < 2) {
    return [];
  }

  const cities = await loadCities();
  const normalizedSearch = searchTerm.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const filtered = cities.filter(city => {
    const normalizedName = city.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const normalizedUf = city.uf.toLowerCase();
    
    return normalizedName.includes(normalizedSearch) || 
           normalizedUf.includes(normalizedSearch) ||
           city.display.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(normalizedSearch);
  });

  // Ordenar por relevância: cidades que começam com o termo primeiro
  filtered.sort((a, b) => {
    const aStartsWith = a.nome.toLowerCase().startsWith(normalizedSearch);
    const bStartsWith = b.nome.toLowerCase().startsWith(normalizedSearch);
    
    if (aStartsWith && !bStartsWith) return -1;
    if (!aStartsWith && bStartsWith) return 1;
    
    // Se ambos começam ou não começam com o termo, ordenar alfabeticamente
    return a.nome.localeCompare(b.nome);
  });

  return filtered.slice(0, limit);
};

/**
 * Obtém as principais cidades brasileiras
 * @param {number} limit - Limite de resultados (padrão: 20)
 * @returns {Array} Lista das principais cidades
 */
export const getMajorCities = (limit = 20) => {
  return MAJOR_CITIES.slice(0, limit).map(city => ({
    ...city,
    display: `${city.nome} - ${city.uf}`
  }));
};

export default {
  searchCities,
  getMajorCities
};