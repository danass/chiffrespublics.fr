// API Configuration for data.gouv.fr Tabular API
// Documentation: https://www.data.gouv.fr/fr/dataservices/api-tabulaire-data-gouv-fr-beta/

const API_BASE = 'https://tabular-api.data.gouv.fr/api/resources';

// Resource IDs for each year's "Caractéristiques" table
// These contain the accident metadata including date, location, conditions
export const CARACT_RESOURCES = {
  2024: '83f0fb0e-e0ef-47fe-93dd-9aaee851674a',
  2023: '104dbb32-704f-4e99-a71e-43563cb604f2',
  2022: '5fc299c0-4598-4c29-b74c-6a67b0cc27e7',
  2021: '85cfdc0c-23e4-4674-9bcd-79a970d7269b',
  2020: '07a88205-83c1-4123-a993-cba5331e8ae0',
  2019: 'e22ba475-45a3-46ac-a0f7-9ca9ed1e283a',
};

// Resource IDs for "Usagers" table (contains gravity/severity data)
// Note: 2024 usagers file doesn't have Tabular API support yet (no preview_url)
export const USAGERS_RESOURCES = {
  // 2024 not available in Tabular API
  2023: '68848e2a-28dd-4efc-9d5f-d512f7dbe66f',
  2022: '62c20524-d442-46f5-bfd8-982c59763ec8',
  2021: 'ba5a1956-7e82-41b7-a602-89d7dd484d7a',
  2020: '78c45763-d170-4d51-a881-e3147802d7ee',
  2019: '36b1b7b3-84b4-4901-9163-59ae8a9e3028',
};

/**
 * Get profile/stats for a resource (total count, etc.)
 */
export async function getResourceProfile(resourceId) {
  const response = await fetch(`${API_BASE}/${resourceId}/profile/`);
  if (!response.ok) throw new Error('Failed to fetch profile');
  return response.json();
}

/**
 * Get data from a resource with pagination
 */
export async function getResourceData(resourceId, options = {}) {
  const params = new URLSearchParams({
    page_size: options.pageSize || 100,
    page: options.page || 1,
  });

  const response = await fetch(`${API_BASE}/${resourceId}/data/?${params}`);
  if (!response.ok) throw new Error('Failed to fetch data');
  return response.json();
}

/**
 * Get total accident count for a year
 */
export async function getYearlyAccidentCount(year) {
  const resourceId = CARACT_RESOURCES[year];
  if (!resourceId) return null;

  const profile = await getResourceProfile(resourceId);
  // API returns total_lines in the profile object
  return profile.profile?.total_lines || 0;
}

/**
 * Get gravity statistics for a year (deaths, injuries)
 * grav field: 1=Indemne, 2=Tué, 3=Blessé hospitalisé, 4=Blessé léger
 */
export async function getGravityStats(year) {
  const resourceId = USAGERS_RESOURCES[year];
  if (!resourceId) return null;

  // Fetch multiple pages to get a sample for statistics
  // For large datasets, this gives us approximate percentages
  let allData = [];
  let page = 1;
  const maxPages = 10; // Limit to avoid too many requests

  while (page <= maxPages) {
    const result = await getResourceData(resourceId, { page, pageSize: 1000 });
    allData = [...allData, ...result.data];

    if (!result.links.next) break;
    page++;
  }

  // Count by gravity
  const counts = { tues: 0, hospitalises: 0, legers: 0, indemnes: 0 };

  for (const user of allData) {
    switch (user.grav) {
      case 2: counts.tues++; break;
      case 3: counts.hospitalises++; break;
      case 4: counts.legers++; break;
      case 1: counts.indemnes++; break;
    }
  }

  return {
    total: allData.length,
    ...counts,
    sampleSize: allData.length,
  };
}

/**
 * Source information for transparency
 */
export const DATA_SOURCE = {
  name: 'BAAC - Ministère de l\'Intérieur',
  dataset: 'Bases de données annuelles des accidents corporels de la circulation routière',
  url: 'https://www.data.gouv.fr/fr/datasets/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2022/',
  api: 'https://tabular-api.data.gouv.fr',
  license: 'Licence Ouverte / Open License',
  provider: 'ONISR',
};
