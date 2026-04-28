import { Redirect } from "expo-router";
import { useContext } from "react";
import { AuthContext } from "../src/context/AuthContext";

export default function Index() {
  const { user } = useContext(AuthContext);

  if (user === undefined) {
    return null;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  return <Redirect href="/(protected)" />;
}