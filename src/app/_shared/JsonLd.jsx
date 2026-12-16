import PropTypes from "prop-types";

// Données structurées schema.org, lues par les moteurs de recherche et les agents IA sans exécuter de JavaScript
export default function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      // « < » échappé pour qu'aucun texte ne puisse fermer la balise script
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

JsonLd.propTypes = {
  data: PropTypes.object.isRequired,
};
