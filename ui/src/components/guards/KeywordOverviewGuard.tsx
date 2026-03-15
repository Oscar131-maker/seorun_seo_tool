import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSearch } from '../../context/SearchContext';
import KeywordOverviewLanding from '../../pages/KeywordOverviewLanding';

/**
 * Shows the landing page only on first visit.
 * After the user has searched at least once, redirect to the results page
 * with the last keyword.
 */
const KeywordOverviewGuard: React.FC = () => {
    const { searchState } = useSearch();

    if (searchState.hasSearched && searchState.lastKeyword) {
        return (
            <Navigate
                to={`/keyword-overview/results?q=${encodeURIComponent(searchState.lastKeyword)}`}
                replace
            />
        );
    }

    return <KeywordOverviewLanding />;
};

export default KeywordOverviewGuard;
