import { fetchMeApi } from "@/features/auth";
import { clearUser, setUser } from "@/redux/userSlice";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

export default function useFetchMe() {
  const dispatch = useDispatch();

  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      try {
        const user = await fetchMeApi();
        if (active) dispatch(setUser(user));
      } catch {
        if (active) dispatch(clearUser());
      }
    };

    fetchUser();

    return () => {
      active = false;
    };
  }, [dispatch]);
}