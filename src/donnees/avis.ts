// Avis de référence affichés lorsque la version publiée n'est pas disponible.
// Les avis déposés sur le site sont ajoutés après modération.
import type { Review } from "../modeles";

export const reviews: Review[] = [
  {
    id: "rusma",
    author: "Rusma F.",
    source: "Google",
    date: "27 juin 2026",
    lieu: "drancy",
    text: "Le menu découverte est vraiment bien servi. J'ai vraiment beaucoup aimé les pastels. Mafé, thieb, yassa, bons plats. Les serveurs étaient très gentils et a l'écoute. Dommage qu'il n'y avait pas de clim ni de ventilateur, étant donné qu'à l'étage il y a un bel espace accueillant mais sans fenêtres.",
  },
  {
    id: "rm",
    author: "R. M.",
    source: "Google",
    date: "26 septembre 2025",
    lieu: "aulnay-sous-bois",
    text: "Commandé hier pour la première fois. Thieb très bon, pilons de poulet cuits juste ce qu’il faut et généreux. Personnel courtois. Un sans faute. Force à vous !",
  },
  {
    id: "mc",
    author: "M. C.",
    source: "Google",
    date: "17 septembre 2025",
    text: "Super bon le yassa le mafe et les allocos ! Je reviendrai avec plaisir !",
  },
  {
    id: "yasko",
    author: "Yasko M.",
    source: "Google",
    date: "5 octobre 2025",
    text: "Une super expérience, j’ai pris pour 50 euros pour un événement familial, leur poulet était parfait leurs Allokos était très bon aussi, je conseille vraiment.",
    lieu: "aulnay-sous-bois",
  },
  {
    id: "andressa",
    author: "Andressa",
    source: "Google",
    date: "27 septembre 2025",
    text: "C'est la 3ème fois que je commande sur Uber Eats et c'est toujours arrivé chaud, tout est très bon et bien emballé.",
    lieu: "aulnay-sous-bois",
  },
  {
    id: "noellis",
    author: "Noéllis T.",
    source: "Uber Eats",
    date: "5 mai 2025",
    text: "Super restaurant ! Et rapide",
  },
  {
    id: "amouna",
    author: "Amouna",
    source: "Google",
    date: "7 août 2025",
    text: "Je recommande vivement Gamaus ! J’avais commandé un poulet yassa, un thiep, un poulet alloco et des pastels au thon à emporter. Il manquait le poulet alloco dans ma commande, mais la direction a été hyper aimable, très réceptive, et n’a pas hésité à me faire un geste commercial. Le poulet alloco que j’ai finalement eu était excellent, vraiment délicieux. La qualité est top, avec un rapport qualité-prix incroyable. Je suis très satisfaite et je reviendrai sans hésiter !",
    lieu: "aulnay-sous-bois",
  },
];
