import { DATA_SOURCE } from '@/lib/api';

export default function SourceInfo() {
    return (
        <div className="source-info">
            <span>📊</span>
            <div>
                <strong>Source :</strong>{' '}
                <a href={DATA_SOURCE.url} target="_blank" rel="noopener noreferrer">
                    {DATA_SOURCE.name}
                </a>
                {' · '}
                <strong>API :</strong>{' '}
                <a href={DATA_SOURCE.api} target="_blank" rel="noopener noreferrer">
                    API Tabulaire data.gouv.fr
                </a>
                {' · '}
                <strong>Licence :</strong> {DATA_SOURCE.license}
            </div>
        </div>
    );
}
