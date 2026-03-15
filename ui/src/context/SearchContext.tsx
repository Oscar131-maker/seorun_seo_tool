import React, { createContext, useContext, useState, useCallback } from 'react';

interface SearchState {
    hasSearched: boolean;
    lastKeyword: string;
    country: string;
    language: string;
    isLoading: boolean;
    error: string | null;
    data: any | null;          // Full API response
}

interface SearchContextValue {
    searchState: SearchState;
    performSearch: (keyword: string, country?: string, language?: string) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    setData: (data: any) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

const DEFAULT_STATE: SearchState = {
    hasSearched: false,
    lastKeyword: '',
    country: 'España',
    language: 'Español',
    isLoading: false,
    error: null,
    data: null,
};

export const SearchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [searchState, setSearchState] = useState<SearchState>(() => {
        const saved = sessionStorage.getItem('semrush_search_state');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                return { ...DEFAULT_STATE, ...parsed, isLoading: false, error: null };
            } catch {
                // ignore
            }
        }
        return DEFAULT_STATE;
    });

    const performSearch = useCallback((keyword: string, country?: string, language?: string) => {
        const newState: SearchState = {
            ...searchState,
            hasSearched: true,
            lastKeyword: keyword,
            country: country || searchState.country,
            language: language || searchState.language,
            isLoading: true,
            error: null,
        };
        setSearchState(newState);
        sessionStorage.setItem('semrush_search_state', JSON.stringify({
            hasSearched: true,
            lastKeyword: keyword,
            country: newState.country,
            language: newState.language,
        }));
    }, [searchState]);

    const setLoading = useCallback((loading: boolean) => {
        setSearchState(prev => ({ ...prev, isLoading: loading }));
    }, []);

    const setError = useCallback((error: string | null) => {
        setSearchState(prev => ({ ...prev, error, isLoading: false }));
    }, []);

    const setData = useCallback((data: any) => {
        setSearchState(prev => ({ ...prev, data, isLoading: false, error: null }));
    }, []);

    return (
        <SearchContext.Provider value={{ searchState, performSearch, setLoading, setError, setData }}>
            {children}
        </SearchContext.Provider>
    );
};

export const useSearch = (): SearchContextValue => {
    const ctx = useContext(SearchContext);
    if (!ctx) throw new Error('useSearch must be used within SearchProvider');
    return ctx;
};
