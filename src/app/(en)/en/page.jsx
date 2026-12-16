import Home from "@/views/Home";
import JsonLd from "@/app/_shared/JsonLd";
import { homeJsonLd } from "@/app/_shared/agentContent";

export default function Page() {
  return (
    <>
      <JsonLd data={homeJsonLd("en")} />
      <Home />
    </>
  );
}
