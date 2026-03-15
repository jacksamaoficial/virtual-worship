import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Mail, Heart } from 'lucide-react';

const footerLinks = {
  recursos: [
    { name: 'Blog', href: '/blog' },
    { name: 'Sermones', href: '/sermones' },
    { name: 'Recursos', href: '/recursos' },
    { name: 'Música', href: '/musica' },
  ],
  comunidad: [
    { name: 'Podcasts', href: '/podcasts' },
    { name: 'Preguntas Bíblicas', href: '/preguntas' },
    { name: 'Devocionales', href: '/devocional' },
    { name: 'Crear Imagen', href: '/crear-imagen' },
  ],
};

export const Footer = () => {
  return (
    <footer className="bg-slate-50 border-t border-slate-200" data-testid="footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center">
                <span className="text-white font-bold text-lg font-heading">VW</span>
              </div>
              <span className="font-heading font-bold text-xl text-slate-900">
                Virtual Worship
              </span>
            </Link>
            <p className="text-slate-600 text-sm leading-relaxed max-w-md mb-6">
              Una plataforma integral de recursos cristianos para pastores, líderes, 
              maestros, músicos y toda la comunidad de fe. Equipando a la iglesia 
              hispana para la gloria de Dios.
            </p>
            
            {/* Social Links */}
            <div className="flex items-center gap-4">
              <a
                href="https://www.instagram.com/virtualworship/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center text-white hover:opacity-90 transition-opacity"
                data-testid="instagram-link"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="mailto:contacto@virtualworship.com"
                className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-300 transition-colors"
                data-testid="email-link"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-heading font-semibold text-slate-900 mb-4">Recursos</h4>
            <ul className="space-y-2">
              {footerLinks.recursos.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-slate-600 hover:text-blue-600 text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-semibold text-slate-900 mb-4">Comunidad</h4>
            <ul className="space-y-2">
              {footerLinks.comunidad.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-slate-600 hover:text-blue-600 text-sm transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-slate-500 text-sm">
              © {new Date().getFullYear()} Virtual Worship. Todos los derechos reservados.
            </p>
            <p className="text-slate-500 text-sm flex items-center gap-1">
              Hecho con <Heart className="w-4 h-4 text-red-500 fill-red-500" /> para la iglesia hispana
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
