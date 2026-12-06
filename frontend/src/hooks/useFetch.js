"use client";

import { useState, useEffect } from "react";
import { handleUnauthorized } from "@/lib/handleUnauthorized";

export const useFetch = ({ url, refetchCount }) => {
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState("")
    const [isError, setIsError] = useState(false)
    const [data, setData] = useState(null)
    

    useEffect(() => {
        // Set when the url changes (or the page closes) before this request
        // answers. Its answer is then ignored, so an older, slower request
        // can't overwrite the newer one's data or error.
        let isStale = false

        const fetchData = async () => {
            try {
                setIsLoading(true)
                setIsError(false)
               
                const response = await fetch(url, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                })

                const result = await response.json();

                if (isStale) return

                if (!response.ok) {
                    setError("There is an error fetching data")
                    setIsError(true)
                    if (response.status === 401) handleUnauthorized(result)
                    return;
                }

                setIsLoading(false)
                setData(result)
                return true
            } catch (error) {
                if (isStale) return false
                setIsError(true)
                setError("Fetching failed")
                return false
            } finally {
                if (!isStale) setIsLoading(false)
            }
        }

        if (!url) return;

        if (url) fetchData()

        return () => {
            isStale = true
        }
    }, [url, refetchCount])


    // with no url nothing is being fetched, even if a request was cut off
    return {isLoading: Boolean(url) && isLoading, isError, data, error}
};
