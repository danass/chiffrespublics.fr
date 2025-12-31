#!/bin/bash
# Download BAAC CSV files from data.gouv.fr for years 2019-2023
# This script downloads caracteristiques, usagers, vehicules, lieux for each year

DATA_DIR="data"

# 2023 URLs
mkdir -p "$DATA_DIR/2023"
echo "Downloading 2023..."
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2023/20241028-103125/caract-2023.csv" -o "$DATA_DIR/2023/caracteristiques.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2023/20241023-153328/usagers-2023.csv" -o "$DATA_DIR/2023/usagers.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2023/20241023-153253/vehicules-2023.csv" -o "$DATA_DIR/2023/vehicules.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2023/20241023-153219/lieux-2023.csv" -o "$DATA_DIR/2023/lieux.csv"

# 2022 URLs
mkdir -p "$DATA_DIR/2022"
echo "Downloading 2022..."
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2021/20231005-093927/carcteristiques-2022.csv" -o "$DATA_DIR/2022/caracteristiques.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2021/20231005-094229/usagers-2022.csv" -o "$DATA_DIR/2022/usagers.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2021/20231005-094147/vehicules-2022.csv" -o "$DATA_DIR/2022/vehicules.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2021/20231005-094112/lieux-2022.csv" -o "$DATA_DIR/2022/lieux.csv"

# 2021 URLs
mkdir -p "$DATA_DIR/2021"
echo "Downloading 2021..."
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2020/20221024-113743/carcteristiques-2021.csv" -o "$DATA_DIR/2021/caracteristiques.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2022/20231009-140337/usagers-2021.csv" -o "$DATA_DIR/2021/usagers.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2020/20221024-113925/vehicules-2021.csv" -o "$DATA_DIR/2021/vehicules.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2020/20221024-113901/lieux-2021.csv" -o "$DATA_DIR/2021/lieux.csv"

# 2020 URLs
mkdir -p "$DATA_DIR/2020"
echo "Downloading 2020..."
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2019/20211110-111202/caracteristiques-2020.csv" -o "$DATA_DIR/2020/caracteristiques.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2019/20211110-111817/usagers-2020.csv" -o "$DATA_DIR/2020/usagers.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2019/20211110-111722/vehicules-2020.csv" -o "$DATA_DIR/2020/vehicules.csv"
curl -sL "https://static.data.gouv.fr/resources/bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere-annees-de-2005-a-2019/20211110-111603/lieux-2020.csv" -o "$DATA_DIR/2020/lieux.csv"

# 2019 URLs
mkdir -p "$DATA_DIR/2019"
echo "Downloading 2019..."
curl -sL "https://static.data.gouv.fr/resources/base-de-donnees-accidents-corporels-de-la-circulation/20201105-104400/caracteristiques-2019.csv" -o "$DATA_DIR/2019/caracteristiques.csv"
curl -sL "https://static.data.gouv.fr/resources/base-de-donnees-accidents-corporels-de-la-circulation/20201105-104232/usagers-2019.csv" -o "$DATA_DIR/2019/usagers.csv"
curl -sL "https://static.data.gouv.fr/resources/base-de-donnees-accidents-corporels-de-la-circulation/20201105-104310/vehicules-2019.csv" -o "$DATA_DIR/2019/vehicules.csv"
curl -sL "https://static.data.gouv.fr/resources/base-de-donnees-accidents-corporels-de-la-circulation/20201105-104338/lieux-2019.csv" -o "$DATA_DIR/2019/lieux.csv"

echo "Download complete!"
echo ""
echo "File sizes:"
du -sh "$DATA_DIR"/*/
